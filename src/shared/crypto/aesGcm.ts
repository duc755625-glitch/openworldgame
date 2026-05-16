import crypto from "crypto";
import { env } from "../../config/env";

function keyFromBase64(base64: string): Buffer {
    const buf = Buffer.from(base64, "base64");
    // Accept 32/24/16 bytes; for AES-256-GCM we expect 32
    return buf;
}

export function encryptJsonToCipherpack(input: unknown): {
    ciphertext: Buffer;
    iv: Buffer;
    tag: Buffer;
} {
    const key = keyFromBase64(env.SAVE_ENCRYPTION_KEY_BASE64);
    const iv = crypto.randomBytes(12); // recommended size for GCM
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

    const plaintext = Buffer.from(JSON.stringify(input), "utf8");
    const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const tag = cipher.getAuthTag();

    return { ciphertext, iv, tag };
}

export function decryptCipherpackToJson<T>(input: {
    ciphertext: Buffer;
    iv: Buffer;
    tag: Buffer;
}): T {
    const key = keyFromBase64(env.SAVE_ENCRYPTION_KEY_BASE64);
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, input.iv);
    decipher.setAuthTag(input.tag);

    const plaintext = Buffer.concat([decipher.update(input.ciphertext), decipher.final()]);
    return JSON.parse(plaintext.toString("utf8")) as T;
}
