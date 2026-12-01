import { HttpError } from "../errors.js";
import { issueTypes } from "../../shared/issueTypes.js";

export function normalizeIssueType(text) {
    return text.trim().replace(/\s+/g, " ");
}

export function readDescription(value) {
    let description = "";
    if (typeof value === "string") {
        description = value.trim();
    }
    if (!description || description.length > 500) {
        throw new HttpError(400, "Enter a description between 1 and 500 characters.");
    }
    return description;
}

export function isLocationValid({ latitude, longitude }) {
    return Number.isFinite(latitude) && Number.isFinite(longitude)
        && latitude >= -90 && latitude <= 90
        && longitude >= -180 && longitude <= 180;
}

export function readReportInput(body) {
    const { issueType, latitude, longitude } = body ?? {};
    if (!issueTypes.includes(issueType)) {
        throw new HttpError(400, "Select an issue type.");
    }

    const report = {
        issueType,
        description: readDescription(body.description),
        location: { latitude, longitude }
    };

    if (issueType === "Other") {
        let otherIssue = "";
        if (typeof body.otherIssue === "string") {
            otherIssue = normalizeIssueType(body.otherIssue);
        }
        if (!otherIssue || otherIssue.length > 60) {
            throw new HttpError(400, "Enter an issue type between 1 and 60 characters.");
        }
        report.otherIssue = otherIssue;
    }

    if (!isLocationValid(report.location)) {
        throw new HttpError(400, "Choose a valid location for the report.");
    }

    return report;
}
