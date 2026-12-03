import { createServer } from "node:http";
import next from "next";
import nextEnv from "@next/env";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { connectDB } from "./db.js";
import { readConfig } from "./config.js";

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
