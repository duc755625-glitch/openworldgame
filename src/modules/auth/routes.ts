import { Router } from "express";
import { authMiddleware } from "../../shared/http/authMiddleware";
import { verifyProviderToken } from "./tokenVerify/dispatch";
import { createOrGetUserByProvider, linkProviderToUser, unlinkProviderFromUser } from "./userLinking";
import { issueSessionTokens } from "./session/sessionService";
import { z } from "zod";

export const authRouter = Router();

const loginSchema = z.object({
    provider: z.enum(["google", "apple", "facebook", "gamecenter"]).or(z.string()),
    token: z.string().min(10),
    nonce: z.string().optional()
});

authRouter.post("/login", async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "invalid_request" });

    const { provider, token, nonce } = parsed.data;

    const verified = await verifyProviderToken({ provider, token, nonce });

    const user = await createOrGetUserByProvider({
        provider: verified.provider,
        providerUserId: verified.providerUserId,
        email: verified.email
    });

    const tokens = await issueSessionTokens({ userId: user.userId });

    return res.json({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: { userId: user.userId }
    });
});

authRouter.post("/token/verify", authMiddleware, async (req, res) => {
    // authMiddleware already verified access token signature/exp
    const userId = res.locals.auth.userId as string;
    return res.json({ userId });
});

authRouter.post("/logout", authMiddleware, async (req, res) => {
    // For first prototype, we can treat logout as refresh token revoke on server side.
    // Implementation in sessionService.
    return res.json({ ok: true });
});

const linkSchema = z.object({
    provider: z.enum(["google", "apple", "facebook", "gamecenter"]).or(z.string()),
    token: z.string().min(10)
});

authRouter.post("/link/provider", authMiddleware, async (req, res) => {
    const parsed = linkSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "invalid_request" });

    const userId = res.locals.auth.userId as string;
    const { provider, token } = parsed.data;

    const verified = await verifyProviderToken({ provider, token });

    await linkProviderToUser({
        userId,
        provider: verified.provider,
        providerUserId: verified.providerUserId
    });

    return res.json({ ok: true });
});

authRouter.post("/unlink/provider", authMiddleware, async (req, res) => {
    const schema = z.object({ provider: z.enum(["google", "apple", "facebook", "gamecenter"]).or(z.string()) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "invalid_request" });

    const userId = res.locals.auth.userId as string;
    const { provider } = parsed.data;

    await unlinkProviderFromUser({ userId, provider });

    return res.json({ ok: true });
});
