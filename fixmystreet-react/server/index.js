import { createServer } from "node:http";
import next from "next";
import nextEnv from "@next/env";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { connectDB } from "./db.js";
import { getPinRadius } from "./services/distance.js";

// Read settings from the environment and stop early if any are missing or invalid.
function readConfig(dev) {
    const production = !dev;
    const sessionSecret = process.env.SESSION_SECRET;
    const port = Number(process.env.PORT || 3000);

    // Render forwards HTTPS requests through one trusted proxy.
    const defaultProxyHops = production && process.env.RENDER === "true" ? 1 : 0;
    const trustProxy = Number(process.env.TRUST_PROXY || defaultProxyHops);

    const publicUrl = process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL;
    const appOrigin = publicUrl ? new URL(publicUrl).origin : undefined;

    if (!sessionSecret || sessionSecret.trim().length < 32) {
        throw new Error("Set SESSION_SECRET to a random value of at least 32 characters.");
    }
    if (production && !appOrigin?.startsWith("https://")) {
        throw new Error("Set APP_ORIGIN to the public HTTPS address in production.");
    }
    if (!Number.isInteger(trustProxy) || trustProxy < 0) {
        throw new Error("TRUST_PROXY must be a non-negative number of trusted proxy hops.");
    }

    return { production, sessionSecret, port, trustProxy, appOrigin, pinRadius: getPinRadius() };
}

async function startServer() {
    const dev = process.argv.includes("--dev");
    process.env.NODE_ENV = dev ? "development" : "production";
    nextEnv.loadEnvConfig(process.cwd(), dev);
    const { production, sessionSecret, port, trustProxy, appOrigin, pinRadius } = readConfig(dev);

    await connectDB(process.env.MONGODB_URI);

    const host = dev ? "127.0.0.1" : "0.0.0.0";
    const server = createServer();
    const site = next({ dev, hostname: host, port, httpServer: server });
    await site.prepare();

    const app = createApp({
        sessionSecret, appOrigin, production, trustProxy, pinRadius,
        handlePage: site.getRequestHandler()
    });
    server.on("request", app);
    server.listen(port, host, () => {
        console.log(`FixMyStreet is running on port ${port} with a ${pinRadius} m grouping radius.`);
    });
}

try {
    await startServer();
} catch (error) {
    const uri = process.env.MONGODB_URI;
    let message = error.message;
    if (uri) {
        message = message.replaceAll(uri, "[MongoDB URI]");
    }
    console.error("FixMyStreet could not start.", message);
    await mongoose.disconnect();
    process.exitCode = 1;
}
