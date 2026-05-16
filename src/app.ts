import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { authRouter } from "./modules/auth/routes";
import { profileRouter } from "./modules/profile/profileRoutes";
import { saveSyncRouter } from "./modules/saveSync/routes";
import { env } from "./config/env";

export const app = express();

app.set("trust proxy", 1);

app.use(helmet());
app.use(
    cors({
        origin: env.CORS_ORIGIN,
        credentials: true
    })
);

app.use(express.json({ limit: "1mb" }));
app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/healthz", (_req, res) => {
    res.json({ ok: true });
});

app.use("/auth", authRouter);
app.use("/profile", profileRouter);
app.use(saveSyncRouter); // already mounted at /save

app.use((req, res) => {
    res.status(404).json({ error: "not_found", path: req.path });
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    // eslint-disable-next-line no-console
    console.error("[server] unhandled_error", err);
    res.status(500).json({ error: "internal_error" });
});
