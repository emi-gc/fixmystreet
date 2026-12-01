import { Router } from "express";
import { HttpError } from "../errors.js";

export function placeRoutes(limiter, fetchPlaces = fetch) {
    const router = Router();

    router.get("/", limiter, async (req, res) => {
        let search = "";
        if (typeof req.query.q === "string") {
            search = req.query.q.trim();
        }
        if (search.length < 2 || search.length > 80) {
            throw new HttpError(400, "Enter a place name or postal code between 2 and 80 characters.");
        }

        // Open-Meteo supplies place matches. The coordinates let React move the map.
        const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
        url.search = new URLSearchParams({ name: search, count: "6", language: "en" }).toString();

        let results;
        try {
            const response = await fetchPlaces(url, { signal: AbortSignal.timeout(5000) });
            if (!response.ok) {
                throw new Error("Geocoding API request failed");
            }
            results = (await response.json()).results ?? [];
            if (!Array.isArray(results)) {
                throw new Error("Unexpected geocoding API response");
            }
        } catch {
            throw new HttpError(502, "Place search is temporarily unavailable. You can still use the map.");
        }

        const places = results.filter((place) => place && Number.isFinite(place.latitude)
            && Number.isFinite(place.longitude) && typeof place.name === "string")
            .map((place) => ({
                id: place.id,
                name: place.name,
                region: place.admin1 || "",
                country: place.country || "",
                latitude: place.latitude,
                longitude: place.longitude
            }));
        res.json({ places });
    });

    return router;
}
