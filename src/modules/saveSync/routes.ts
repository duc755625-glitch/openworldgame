import { Router } from "express";
import { authMiddleware } from "../../shared/http/authMiddleware";
import { downloadSaveForUser, uploadSaveForUser } from "./saveService";

export const saveSyncRouter = Router();

saveSyncRouter.get("/save", authMiddleware, async (req, res) => {
    const userId = res.locals.auth?.userId;
    if (!userId) return res.status(401).json({ error: "missing_auth" });

    const save = await downloadSaveForUser({ userId });
    return res.json(save);
});

saveSyncRouter.post("/save/upload", authMiddleware, async (req, res) => {
    const userId = res.locals.auth?.userId;
    if (!userId) return res.status(401).json({ error: "missing_auth" });

    const body = req.body as {
        clientSaveId: string;
        baseServerSaveVersion: number;
        saveSchemaVersion: number;
        payload: unknown;
        payloadHmac: string;
    };

    const result = await uploadSaveForUser({
        userId,
        clientSaveId: body.clientSaveId,
        baseServerSaveVersion: body.baseServerSaveVersion,
        saveSchemaVersion: body.saveSchemaVersion,
        payload: body.payload,
        payloadHmac: body.payloadHmac
    });

    return res.json(result);
});
