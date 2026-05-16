import dotenv from "dotenv";

dotenv.config();

function mustGet(name: string): string {
    const v = process.env[name];
    if (!v) throw new Error(`Missing env var: ${name}`);
    return v;
}

export const env = {
    NODE_ENV: process.env.NODE_ENV ?? "development",
    PORT: Number(process.env.PORT ?? 3000),
    CORS_ORIGIN: process.env.CORS_ORIGIN ?? "http://localhost:3000",

    // JWT / session
    JWT_SECRET: process.env.JWT_SECRET ?? mustGet("JWT_SECRET"),

    // Security / rate limiting
    RATE_LIMIT_WINDOW_MS: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 15 * 60_000),
    RATE_LIMIT_MAX: Number(process.env.RATE_LIMIT_MAX ?? 120),

    // Save sync
    SAVE_ENCRYPTION_KEY_BASE64: process.env.SAVE_ENCRYPTION_KEY_BASE64 ?? mustGet("SAVE_ENCRYPTION_KEY_BASE64"),
    SAVE_HMAC_SECRET_BASE64: process.env.SAVE_HMAC_SECRET_BASE64 ?? mustGet("SAVE_HMAC_SECRET_BASE64"),

    // DB
    DATABASE_URL: process.env.DATABASE_URL ?? mustGet("DATABASE_URL")
};
