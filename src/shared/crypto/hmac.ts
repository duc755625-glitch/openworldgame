import crypto from "crypto";
import stableStringify from "./stableStringify";

export function hmacSha256Hex(input: string, keyB64?: string): string {
    // Key comes from env by default (server-side secret)
    // NOTE: In this prototype we accept optional key override for tests.
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const key =
        keyB64 ??
        // Lazy import to avoid circular deps in some setups
        (process.env.SAVE_HMAC_SECRET_BASE64 as string);

    if (!key) throw new Error("missing_hmac_secret");

    const keyBuf = Buffer.from(key, "base64");
    const mac = crypto.createHmac("sha256", keyBuf).update(stableStringify(input)).digest("hex");
    return mac;
}
