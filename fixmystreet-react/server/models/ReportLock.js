import mongoose from "mongoose";

// Creating and deleting pins updates this same document inside a transaction.
const reportLockSchema = new mongoose.Schema({
    _id: String,
    version: { type: Number, default: 0 }
}, { collection: "street_report_locks" });

export default mongoose.model("ReportLock", reportLockSchema);
