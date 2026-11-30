export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// Every route can throw an HttpError and get the same JSON response format.
export function handleError(error, req, res, next) {
    if (res.headersSent) {
        return next(error);
    }
    if (error instanceof HttpError) {
        return res.status(error.status).json({ error: error.message });
    }
    if (error.code === 11000) {
        return res.status(409).json({ error: "An account already uses that email." });
    }
    if (error.type === "entity.parse.failed") {
        return res.status(400).json({ error: "Send a valid JSON request." });
    }
    if (error.status === 413) {
        return res.status(413).json({ error: "The request was too large." });
    }
    if (error.code === "ENOENT" && !req.path.startsWith("/api/")) {
        return res.status(404).send("Run npm run build or start the Vite development server.");
    }
    console.error(`Request failed: ${req.method} ${req.path}`, error.name, error.code || "");
    return res.status(500).json({ error: "Something went wrong. Please try again." });
}
