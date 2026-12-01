import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./db.js";
import { getPinRadius } from "./services/distance.js";
import { saveReport } from "./services/pins.js";
import { isLocationValid, normalizeIssueType } from "./services/reportInput.js";
import { issueTypes } from "../shared/issueTypes.js";

async function importLegacyReports() {
    const sourceUri = process.env.LEGACY_MONGODB_URI;
    if (!sourceUri) {
        throw new Error("Set LEGACY_MONGODB_URI to the original database (use a read-only login).");
    }
    const radius = getPinRadius();
    await connectDB(process.env.MONGODB_URI);
    const source = await mongoose.createConnection(sourceUri, {
        autoCreate: false, autoIndex: false, serverSelectionTimeoutMS: 10000
    }).asPromise();
    let added = 0;
    let skipped = 0;

    try {
        // The original app stored each report in its own record in the reports collection.
        const legacyReports = source.db.collection("reports").find({}).sort({ createdAt: 1, _id: 1 });
        for await (const record of legacyReports) {
            const legacyId = record._id;
            let issue = "";
            if (typeof record.issueType === "string") {
                issue = normalizeIssueType(record.issueType);
            }
            let description = "";
            if (typeof record.description === "string") {
                description = record.description.trim();
            }
            if (!mongoose.isObjectIdOrHexString(legacyId) || !issue || !description
                || !record.location || !isLocationValid(record.location)) {
                skipped++;
                continue;
            }
            let createdAt = record.createdAt;
            if (!(createdAt instanceof Date)) {
                createdAt = new mongoose.Types.ObjectId(legacyId).getTimestamp();
            }
            const fields = { legacyId, description, location: record.location, createdAt };
            if (issueTypes.includes(issue) && issue !== "Other") {
                fields.issueType = issue;
            } else {
                fields.issueType = "Other";
                fields.otherIssue = issue;
            }

            const result = await saveReport(fields, radius);
            if (result) {
                added++;
            } else {
                skipped++;
            }
        }
    } finally {
        await source.close();
    }
    console.log(`Imported ${added} legacy reports. Skipped ${skipped} invalid or already-imported reports.`);
}

try {
    await importLegacyReports();
} catch (error) {
    let message = error.message;
    for (const uri of [process.env.MONGODB_URI, process.env.LEGACY_MONGODB_URI]) {
        if (uri) {
            message = message.replaceAll(uri, "[MongoDB URI]");
        }
    }
    console.error("Legacy import stopped.", message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
