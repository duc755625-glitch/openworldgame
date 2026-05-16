import { pool } from "../../config/db";
import { encryptJsonToCipherpack, decryptCipherpackToJson } from "../../shared/crypto/aesGcm";
import { hmacSha256Hex } from "../../shared/crypto/hmac";
import { resolveSaveConflict } from "./conflict/resolver";
import { migrateSaveToLatest } from "./migration/saveMigration";

type SavePayloadEnvelope = {
    schemaVersion: number;
    payload: unknown;
};

export async function downloadSaveForUser(input: { userId: string }): Promise<{
    serverSaveVersion: number;
    saveSchemaVersion: number;
    payload: unknown | null;
}> {
    const current = await pool.query(
        `SELECT server_save_version, save_schema_version
         FROM save_current WHERE user_id=$1`,
        [input.userId]
    );

    if (current.rowCount === 0) {
        return { serverSaveVersion: 0, saveSchemaVersion: 1, payload: null };
    }

    const serverSaveVersion = current.rows[0].server_save_version as number;
    const saveSchemaVersion = current.rows[0].save_schema_version as number;

    const row = await pool.query(
        `SELECT payload_ciphertext, payload_iv, payload_tag, payload_hmac
         FROM save_snapshots
         WHERE user_id=$1 AND server_save_version=$2`,
        [input.userId, serverSaveVersion]
    );

    if (row.rowCount === 0) {
        return { serverSaveVersion: 0, saveSchemaVersion, payload: null };
    }

    const rec = row.rows[0] as {
        payload_ciphertext: Buffer | null;
        payload_iv: Buffer | null;
        payload_tag: Buffer | null;
        payload_hmac: string;
    };

    if (!rec.payload_ciphertext || !rec.payload_iv || !rec.payload_tag) {
        return { serverSaveVersion, saveSchemaVersion, payload: null };
    }

    // Integrity check (server recomputes)
    const plaintextCanonical = decryptCipherpackToJson<string>({
        ciphertext: rec.payload_ciphertext,
        iv: rec.payload_iv,
        tag: rec.payload_tag
    });

    const expectedHmac = hmacSha256Hex(plaintextCanonical);
    if (expectedHmac !== rec.payload_hmac) {
        // Tamper detected -> refuse to load (prototype)
        throw new Error("save_payload_integrity_failed");
    }

    const envelope = JSON.parse(plaintextCanonical) as SavePayloadEnvelope;
    return {
        serverSaveVersion,
        saveSchemaVersion: envelope.schemaVersion,
        payload: envelope.payload
    };
}

export async function uploadSaveForUser(input: {
    userId: string;
    clientSaveId: string;
    baseServerSaveVersion: number;
    saveSchemaVersion: number;
    payload: unknown;
    payloadHmac: string; // client-provided hmac over plaintextCanonical (optional in prototype)
}): Promise<{ serverSaveVersion: number; resolved: boolean }> {
    // 1) Dedupe retries by (user_id, client_save_id)
    const dedupe = await pool.query(
        `SELECT server_save_version
         FROM save_snapshots
         WHERE user_id=$1 AND client_save_id=$2`,
        [input.userId, input.clientSaveId]
    );

    if (dedupe.rowCount > 0) {
        return { serverSaveVersion: dedupe.rows[0].server_save_version as number, resolved: true };
    }

    // 2) Load current server save (version + decrypted payload)
    const current = await pool.query(
        `SELECT server_save_version, save_schema_version
         FROM save_current WHERE user_id=$1`,
        [input.userId]
    );

    const serverSaveVersion = current.rowCount ? (current.rows[0].server_save_version as number) : 0;
    const serverSchemaVersion = current.rowCount ? (current.rows[0].save_schema_version as number) : 1;

    // 3) If no server save, baseMatches is true by definition
    const baseMatches = input.baseServerSaveVersion === serverSaveVersion;

    let serverPayload: unknown | null = null;
    if (current.rowCount) {
        const serverDownload = await downloadSaveForUser({ userId: input.userId });
        if (serverDownload.payload != null) serverPayload = serverDownload.payload;
    }

    // 4) Migrate client payload to latest server schema model (prototype: no-op for now)
    const migratedClient = migrateSaveToLatest({
        fromSchemaVersion: input.saveSchemaVersion,
        payload: input.payload
    });

    // 5) Resolve conflict deterministically
    const resolvedPayload = resolveSaveConflict({
        baseServerSaveVersion: input.baseServerSaveVersion,
        serverSave: serverPayload,
        clientSave: migratedClient
    });

    // 6) Encrypt resolved payload + store snapshot
    const nextVersion = serverSaveVersion + 1;

    const envelope: SavePayloadEnvelope = {
        schemaVersion: input.saveSchemaVersion, // prototype: keep client schema; later server will set to latest
        payload: resolvedPayload
    };

    // Canonical plaintext: envelope JSON string
    const plaintextCanonical = JSON.stringify(envelope);
    const cipherpack = encryptJsonToCipherpack(plaintextCanonical);

    const serverHmac = hmacSha256Hex(plaintextCanonical);

    await pool.query("BEGIN");
    try {
        await pool.query(
            `INSERT INTO save_snapshots
             (id, user_id, server_save_version, save_schema_version,
              payload_ciphertext, payload_iv, payload_tag, payload_hmac, client_save_id)
             VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, $6, $7, $8)
             `,
            [
                input.userId,
                nextVersion,
                envelope.schemaVersion,
                cipherpack.ciphertext,
                cipherpack.iv,
                cipherpack.tag,
                serverHmac,
                input.clientSaveId
            ]
        );

        await pool.query(
            `INSERT INTO save_current(user_id, server_save_version, save_schema_version)
             VALUES($1,$2,$3)
             ON CONFLICT (user_id) DO UPDATE
             SET server_save_version=EXCLUDED.server_save_version,
                 save_schema_version=EXCLUDED.save_schema_version,
                 updated_at=NOW()`,
            [input.userId, nextVersion, envelope.schemaVersion]
        );

        await pool.query("COMMIT");
    } catch (e) {
        await pool.query("ROLLBACK");
        throw e;
    }

    return { serverSaveVersion: nextVersion, resolved: !baseMatches };
}
