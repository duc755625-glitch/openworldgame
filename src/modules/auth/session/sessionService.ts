import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../../../config/db";
import { env } from "../../../config/env";

export async function issueSessionTokens(input: { userId: string }): Promise<{
    accessToken: string;
    refreshToken: string;
}> {
    const accessToken = jwt.sign({ sub: input.userId }, env.JWT_SECRET, { expiresIn: "15m" });

    const refreshTokenPlain = `r_${input.userId}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const refreshTokenHash = await bcrypt.hash(refreshTokenPlain, 12);

    // NOTE: schema uses expires_at + revoked_at in migration
    await pool.query(
        `INSERT INTO sessions(id, user_id, refresh_token_hash, expires_at, revoked_at)
     VALUES (gen_random_uuid(), $1, $2, NOW() + INTERVAL '30 days', NULL)`,
        [input.userId, refreshTokenHash]
    );

    return { accessToken, refreshToken: refreshTokenPlain };
}

export async function revokeRefreshToken(input: { userId: string; refreshToken: string }): Promise<{ ok: true }> {
    // Validate format by verifying JWT access token is handled by authMiddleware;
    // here we just revoke the provided refresh token.
    const { refreshToken } = input;

    const rows = await pool.query(
        `SELECT id FROM sessions
     WHERE user_id=$1 AND refresh_token_hash IS NOT NULL AND revoked_at IS NULL
     LIMIT 50`,
        [input.userId]
    );

    // Prototype: brute-force compare refresh token against active sessions.
    // In production: store refreshTokenHash and compare via constant-time equality using hash derivation strategy.
    for (const row of rows.rows) {
        const sessionId = row.id as string;
        const session = await pool.query(
            `SELECT refresh_token_hash FROM sessions WHERE id=$1 AND user_id=$2 AND revoked_at IS NULL LIMIT 1`,
            [sessionId, input.userId]
        );

        const hash = session.rows[0]?.refresh_token_hash as string | undefined;
        if (!hash) continue;

        const matches = await bcrypt.compare(refreshToken, hash);
        if (matches) {
            await pool.query(`UPDATE sessions SET revoked_at=NOW() WHERE id=$1`, [sessionId]);
            return { ok: true };
        }
    }

    // Idempotent response: don't reveal whether it existed
    return { ok: true };
}
