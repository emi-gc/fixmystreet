import mongoose from "mongoose";
import { setServers } from "node:dns";
import Pin from "./models/Pin.js";
import Report from "./models/Report.js";
import ReportLock from "./models/ReportLock.js";
import User from "./models/User.js";

export async function connectDB(uri, dbName) {
    if (!uri) {
        throw new Error("Set MONGODB_URI before starting FixMyStreet.");
    }

    // Some network DNS servers refuse the SRV queries used by Atlas.
    const dnsServers = process.env.MONGODB_DNS_SERVERS?.split(",").map((server) => server.trim()).filter(Boolean);
    if (uri.startsWith("mongodb+srv://") && dnsServers?.length) {
        setServers(dnsServers);
    }

    await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 10000 });
    const databaseInfo = await mongoose.connection.db.admin().command({ hello: 1 });
    if (!databaseInfo.setName && databaseInfo.msg !== "isdbgrid") {
        throw new Error("Use MongoDB Atlas or a MongoDB replica set. Pin grouping requires transactions.");
    }

    // Build indexes and initialize the write lock before handling any requests.
    await Promise.all([User.init(), Pin.init(), Report.init(), ReportLock.init()]);
    try {
        await ReportLock.updateOne(
            { _id: "pin-writes" },
            { $setOnInsert: { version: 0 } },
            { upsert: true }
        );
    } catch (error) {
        // Another app instance can initialize the same lock during startup.
        if (error.code !== 11000) {
            throw error;
        }
    }
}
