import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { connectDB } from "./db.js";
import { getPinRadius } from "./services/distance.js";

async function startServer() {
    const production = process.env.NODE_ENV === "production";
    const sessionSecret = process.env.SESSION_SECRET;
    const port = Number(process.env.PORT || 3000);
    // Render handles HTTPS before forwarding requests to Express. this fixed the logout thing that was happenign i hate this
    const defaultProxyHops = production && process.env.RENDER === "true" ? 1 : 0;
    const trustProxy = Number(process.env.TRUST_PROXY || defaultProxyHops);
    const pinRadius = getPinRadius();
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

    await connectDB(process.env.MONGODB_URI);
    const app = createApp({ sessionSecret, appOrigin, production, trustProxy, pinRadius });
    const host = production ? "0.0.0.0" : "127.0.0.1";
    app.listen(port, host, () => {
        console.log(`FixMyStreet is running on port ${port} with a ${pinRadius} m grouping radius.`);
    });
}

try {
    await startServer();
} catch (error) {
    const uri = process.env.MONGODB_URI;
    const message = uri ? error.message.replaceAll(uri, "[MongoDB URI]") : error.message;
    console.error("FixMyStreet could not start.", message);
    await mongoose.disconnect();
    process.exitCode = 1;
}
