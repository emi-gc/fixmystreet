import mongoose from "mongoose";
import { locationSchema } from "./Pin.js";

const reportSchema = new mongoose.Schema({
    pinId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Pin",
        required: true,
        index: true
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
        index: true
    },
    issueType: { type: String, required: true },
    otherIssue: String,
    description: { type: String, required: true },
    location: { type: locationSchema, required: true },
    // Legacy reports have no account. Their original ID makes the import repeatable.
    legacyId: { type: mongoose.Schema.Types.ObjectId, unique: true, sparse: true }
}, { timestamps: true, collection: "street_reports" });

export default mongoose.model("Report", reportSchema);
