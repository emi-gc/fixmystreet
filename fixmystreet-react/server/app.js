import express from "express";
import { randomBytes } from "node:crypto";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import { handleError, HttpError } from "./errors.js";
import { authRoutes } from "./routes/auth.js";
import { placeRoutes } from "./routes/places.js";
import { reportRoutes } from "./routes/reports.js";
import { sessionMiddleware } from "./services/session.js";

function sameOrigin(appOrigin) {
    return (req, res, next) => {
        const origin = req.get("Origin");
        const expected = appOrigin || `${req.protocol}://${req.get("Host")}`;
        const outsideSite = ["same-site", "cross-site"].includes(req.get("Sec-Fetch-Site"));
        const readOnly = ["GET", "HEAD", "OPTIONS"].includes(req.method);

        // Forms and scripts from another site cannot submit changes with our cookie.
        if (!readOnly && (outsideSite || (origin && origin !== expected))) {
            throw new HttpError(403, "This request must come from the FixMyStreet website.");
        }
        next();
    };
}

function limitRequests(limit, message, skip) {
    return rateLimit({
        windowMs: 60 * 1000,
        limit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        message: { error: message },
        skip
    });
}

// Helmet headers. Production adds the HTTPS-only rules.
function createSecurityHeaders(production) {
    let upgradeInsecureRequests = null;
    let strictTransportSecurity = false;
    if (production) {
        upgradeInsecureRequests = [];
        strictTransportSecurity = undefined;
    }

    return helmet({
        contentSecurityPolicy: {
            directives: {
                // Next.js adds this nonce to its inline hydration scripts.
                scriptSrc: [
                    "'self'",
                    (req, res) => "'nonce-" + res.locals.scriptNonce + "'",
                    ...(!production ? ["'unsafe-eval'"] : [])
                ],
                imgSrc: ["'self'", "data:", "https://tile.openstreetmap.org"],
                styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
                fontSrc: ["'self'", "https://fonts.gstatic.com"],
                upgradeInsecureRequests
            }
        },
        strictTransportSecurity,
        referrerPolicy: { policy: "strict-origin-when-cross-origin" }
    });
}

export function createApp({ sessionSecret, appOrigin, production, trustProxy, pinRadius, fetchPlaces, handlePage }) {
    const app = express();
    app.disable("x-powered-by");
    if (trustProxy) {
        app.set("trust proxy", trustProxy);
    }

    const securityHeaders = createSecurityHeaders(production);
    app.use((req, res, next) => {
        res.locals.scriptNonce = randomBytes(16).toString("base64");
        securityHeaders(req, res, next);
    });

    app.use("/api", (req, res, next) => {
        res.set("Cache-Control", "no-store");
        next();
    });

    app.get("/api/health", (req, res) => {
        if (mongoose.connection.readyState === 1) {
            res.status(200).json({ status: "ok" });
        } else {
            res.status(503).json({ status: "unavailable" });
        }
    });

    const session = sessionMiddleware(sessionSecret, production);
    const skipReads = (req) => req.method === "GET";
    const authLimiter = limitRequests(12, "Too many account attempts. Try again in a minute.", skipReads);
    const reportLimiter = limitRequests(30, "Too many report changes. Try again in a minute.", skipReads);
    const searchLimiter = limitRequests(30, "Too many searches. Try again in a minute.");

    app.use("/api", sameOrigin(appOrigin));
    app.use("/api", express.json({ limit: "16kb" }));
    app.use("/api/auth", authLimiter, session, authRoutes(production));
    app.use("/api/reports", reportLimiter, session);
    app.use("/api/places", placeRoutes(searchLimiter, fetchPlaces));
    app.use("/api", reportRoutes(pinRadius));
    app.use("/api", (req, res) => {
        res.status(404).json({ error: "API route not found." });
    });

    if (handlePage) {
        app.use((req, res) => {
            req.headers["content-security-policy"] = res.get("Content-Security-Policy");
            return handlePage(req, res);
        });
    }

    // Express forwards thrown errors from async routes here.
    app.use(handleError);

    return app;
}
