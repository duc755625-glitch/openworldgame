import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";

export type AuthContext = {
    userId: string;
};

declare global {
    namespace Express {
        interface Response {
            locals: {
                auth?: AuthContext;
            };
        }
    }
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "missing_token" });

    const token = header.slice("Bearer ".length);

    try {
        const decoded = jwt.verify(token, env.JWT_SECRET) as { sub?: string; exp?: number };
        if (!decoded?.sub) return res.status(401).json({ error: "invalid_token" });

        res.locals.auth = { userId: decoded.sub };
        return next();
    } catch {
        return res.status(401).json({ error: "invalid_token" });
    }
}
