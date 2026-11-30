import mongoose from "mongoose";
import { HttpError } from "../errors.js";
import Pin from "../models/Pin.js";
import Report from "../models/Report.js";
import ReportLock from "../models/ReportLock.js";
import { findNearestPin } from "./distance.js";
import { normalizeIssueType } from "./reportInput.js";

export function toMyReport(report) {
    return {
        id: report._id.toString(),
        pinId: report.pinId.toString(),
        issueType: report.issueType,
        otherIssue: report.otherIssue,
        description: report.description,
        location: report.location,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt
    };
}

function toPublicPin(pin, reports) {
    return {
        id: pin._id.toString(),
        issueType: pin.issueType,
        location: pin.location,
        reportCount: reports.length,
        reports: reports.map((report) => ({
            id: report._id.toString(),
            description: report.description,
            createdAt: report.createdAt
        }))
    };
}

export async function listPins() {
    // Join each pin to its reports, selecting only the fields visible on the public map.
    const pins = await Pin.aggregate([
        {
            $lookup: {
                from: Report.collection.name,
                localField: "_id",
                foreignField: "pinId",
                pipeline: [
                    { $sort: { createdAt: 1, _id: 1 } },
                    { $project: { description: 1, createdAt: 1 } }
                ],
                as: "reports"
            }
        },
        { $match: { "reports.0": { $exists: true } } }
    ]);
    return pins.map((pin) => toPublicPin(pin, pin.reports));
}

function writePins(write) {
    return mongoose.connection.transaction(async (session) => {
        // Both writers update this row first. MongoDB retries a competing transaction
        // before it decides whether to reuse, create or remove a pin.
        await ReportLock.updateOne({ _id: "pin-writes" }, { $inc: { version: 1 } }, { session });
        return write(session);
    });
}

export function saveReport(reportFields, radius) {
    return writePins(async (session) => {
        if (reportFields.legacyId) {
            const imported = await Report.exists({ legacyId: reportFields.legacyId }).session(session);
            if (imported) {
                return null;
            }
        }

        const issueType = reportFields.otherIssue || reportFields.issueType;
        const issueKey = normalizeIssueType(issueType).toLowerCase();
        const matchingPins = await Pin.find({ issueKey }).sort({ _id: 1 }).session(session);
        let pin = findNearestPin(matchingPins, reportFields.location, radius);
        const merged = Boolean(pin);

        if (!pin) {
            pin = new Pin({ issueType, issueKey, location: reportFields.location });
            await pin.save({ session });
        }

        const report = new Report({ ...reportFields, pinId: pin._id });
        await report.save({ session });

        // The legacy importer only checks whether the report was saved.
        if (reportFields.legacyId) {
            return { report: toMyReport(report), merged };
        }
        const pinReports = await Report.find({ pinId: pin._id })
            .select("description createdAt")
            .sort({ createdAt: 1, _id: 1 })
            .session(session);
        return { report: toMyReport(report), pin: toPublicPin(pin, pinReports), merged };
    });
}

export function deleteMyReport(id, owner) {
    return writePins(async (session) => {
        const report = await Report.findOneAndDelete({ _id: id, owner }, { session });
        if (!report) {
            throw new HttpError(404, "Report not found.");
        }

        // Keep the pin and its location as long as any report still belongs to it.
        const remaining = await Report.exists({ pinId: report.pinId }).session(session);
        if (!remaining) {
            await Pin.deleteOne({ _id: report.pinId }, { session });
        }
    });
}
