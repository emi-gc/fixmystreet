import { Router } from "express";
import mongoose from "mongoose";
import { HttpError } from "../errors.js";
import Report from "../models/Report.js";
import { requireUser } from "../services/session.js";
import { deleteMyReport, listPins, saveReport, toMyReport } from "../services/pins.js";
import { readDescription, readReportInput } from "../services/reportInput.js";

function readReportId(id) {
    if (!mongoose.isObjectIdOrHexString(id)) {
        throw new HttpError(404, "Report not found.");
    }
    return id;
}

export function reportRoutes(radius) {
    const router = Router();

    router.get("/pins", async (req, res) => {
        res.json({ pins: await listPins() });
    });

    router.use("/reports", requireUser);

    router.get("/reports/mine", async (req, res) => {
        const reports = await Report.find({ owner: req.user._id }).sort({ createdAt: -1 });
        res.json({ reports: reports.map(toMyReport) });
    });

    router.post("/reports", async (req, res) => {
        const fields = readReportInput(req.body);
        const result = await saveReport({ ...fields, owner: req.user._id }, radius);
        res.status(201).json(result);
    });

    router.patch("/reports/:id", async (req, res) => {
        const id = readReportId(req.params.id);
        const description = readDescription(req.body?.description);
        // Checking owner in the query prevents editing another account's report.
        const report = await Report.findOneAndUpdate(
            { _id: id, owner: req.user._id },
            { $set: { description } },
            { returnDocument: "after" }
        );
        if (!report) {
            throw new HttpError(404, "Report not found.");
        }
        res.json({ report: toMyReport(report) });
    });

    router.delete("/reports/:id", async (req, res) => {
        const id = readReportId(req.params.id);
        await deleteMyReport(id, req.user._id);
        res.sendStatus(204);
    });

    return router;
}
