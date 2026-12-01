import { once } from "node:events";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { test } from "node:test";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import { connectDB } from "../db.js";

const mongoUri = process.env.TEST_MONGODB_URI;
const password = "sample-pass-for-test";
const firstAccount = { name: "Test Reporter One", email: "one@example.test", password };
const secondAccount = { name: "Test Reporter Two", email: "two@example.test", password };
const location = { latitude: 20.6742, longitude: -103.4386 };

let skip = false;
if (!mongoUri) {
    skip = "Set TEST_MONGODB_URI to run the API test against a replica set.";
}

test("accounts, grouped reports, place search and concurrent writes work with MongoDB", { skip }, async () => {
    // A fresh, randomly named database keeps the test away from application data.
    const testDatabase = `fixmystreet_test_${randomBytes(6).toString("hex")}`;
    let server;

    try {
        await connectDB(mongoUri, testDatabase);
        const app = createApp({
            sessionSecret: randomBytes(32).toString("hex"),
            pinRadius: 35,
            fetchPlaces: async (url) => {
                if (url.searchParams.get("name") === "offline") {
                    throw new Error("Simulated service outage");
                }
                assert.equal(url.origin, "https://geocoding-api.open-meteo.com");
                assert.equal(url.searchParams.get("name"), "Guadalajara");
                return new Response(JSON.stringify({ results: [
                    { id: 1, name: "Guadalajara", admin1: "Jalisco", country: "Mexico", ...location }
                ] }));
            }
        });
        server = app.listen(0, "127.0.0.1");
        await once(server, "listening");
        const base = `http://127.0.0.1:${server.address().port}/api`;

        async function request(path, method = "GET", body, cookie, origin) {
            const headers = {};
            if (body !== undefined) headers["Content-Type"] = "application/json";
            if (cookie) headers.Cookie = cookie;
            if (origin) headers.Origin = origin;
            const response = await fetch(base + path, { method, headers, body: JSON.stringify(body) });
            let data = null;
            if (response.status !== 204) {
                data = await response.json();
            }
            return {
                status: response.status,
                data,
                setCookie: response.headers.get("set-cookie")
            };
        }

        const firstReport = { issueType: "Pothole", description: "Needs attention", ...location };
        assert.equal((await request("/health")).status, 200);
        assert.equal((await request("/reports", "POST", firstReport)).status, 401);
        assert.deepEqual((await request("/pins")).data.pins, []);

        const firstSession = await request("/auth/register", "POST", firstAccount);
        assert.equal(firstSession.status, 201);
        assert.match(firstSession.setCookie, /HttpOnly/);
        assert.match(firstSession.setCookie, /SameSite=Lax/);
        const firstCookie = firstSession.setCookie.split(";")[0];
        const secondSession = await request("/auth/register", "POST", secondAccount);
        const secondCookie = secondSession.setCookie.split(";")[0];

        assert.equal((await request("/auth/register", "POST", firstAccount)).status, 409);
        assert.deepEqual((await request("/auth/me", "GET", undefined, firstCookie)).data.user, firstSession.data.user);
        assert.equal((await request("/reports", "POST", firstReport, firstCookie, "https://outside.example")).status, 403);

        const adjacentReport = { ...firstReport, latitude: location.latitude + 0.00023, description: "Another sighting" };
        const [first, adjacent] = await Promise.all([
            request("/reports", "POST", firstReport, firstCookie),
            request("/reports", "POST", adjacentReport, secondCookie)
        ]);
        assert.equal(first.status, 201);
        assert.equal(adjacent.status, 201);
        assert.equal(first.data.pin.id, adjacent.data.pin.id);
        assert.deepEqual([first.data.merged, adjacent.data.merged].sort(), [false, true]);

        const far = await request("/reports", "POST", { ...firstReport, latitude: location.latitude + 0.00060 }, firstCookie);
        const different = await request("/reports", "POST", { ...firstReport, issueType: "Low lights" }, firstCookie);
        assert.equal(far.data.merged, false);
        assert.equal(different.data.merged, false);
        const nearFar = await request("/reports", "POST", { ...firstReport, latitude: location.latitude + 0.00045 }, firstCookie);
        assert.equal(nearFar.data.pin.id, far.data.pin.id);

        const publicPins = (await request("/pins")).data.pins;
        assert.equal(publicPins.length, 3);
        const groupedPin = publicPins.find((pin) => pin.id === first.data.pin.id);
        assert.equal(groupedPin.reportCount, 2);
        assert.deepEqual(Object.keys(groupedPin.reports[0]).sort(), ["createdAt", "description", "id"]);

        const firstPath = "/reports/" + first.data.report.id;
        const adjacentPath = "/reports/" + adjacent.data.report.id;
        assert.equal((await request(firstPath, "PATCH", { description: "Forbidden" }, secondCookie)).status, 404);
        assert.equal((await request(firstPath, "DELETE", undefined, secondCookie)).status, 404);
        assert.equal((await request(firstPath, "PATCH", { description: "Updated" }, firstCookie)).data.report.description, "Updated");
        assert.equal((await request("/reports/mine", "GET", undefined, secondCookie)).data.reports.length, 1);

        assert.equal((await request(adjacentPath, "DELETE", undefined, secondCookie)).status, 204);
        assert.equal((await request("/pins")).data.pins.find((pin) => pin.id === groupedPin.id).reportCount, 1);
        const [deleted, added] = await Promise.all([
            request(firstPath, "DELETE", undefined, firstCookie),
            request("/reports", "POST", firstReport, secondCookie)
        ]);
        assert.equal(deleted.status, 204);
        assert.equal(added.status, 201);
        const afterReplace = (await request("/pins")).data.pins;
        assert.equal(afterReplace.length, 3);
        assert.equal(afterReplace.find((pin) => pin.id === added.data.pin.id).reportCount, 1);

        const places = await request("/places?q=Guadalajara");
        assert.deepEqual(places.data.places, [{ id: 1, name: "Guadalajara", region: "Jalisco", country: "Mexico", ...location }]);
        assert.equal((await request("/places?q=offline")).status, 502);
        assert.equal((await request("/places?q=x")).status, 400);

        const changed = { name: "Updated Reporter", email: "updated@example.test", newPassword: "new-test-password" };
        const otherSession = await request("/auth/login", "POST", { email: firstAccount.email, password });
        const otherCookie = otherSession.setCookie.split(";")[0];
        assert.equal((await request("/auth/me", "PATCH", changed, firstCookie)).status, 403);
        const updated = await request("/auth/me", "PATCH", { ...changed, currentPassword: password }, firstCookie);
        assert.equal(updated.data.user.email, changed.email);
        assert.equal((await request("/auth/me", "GET", undefined, firstCookie)).data.user, null);
        assert.equal((await request("/auth/me", "GET", undefined, otherCookie)).data.user, null);

        const newCookie = updated.setCookie.split(";")[0];
        assert.equal((await request("/auth/logout", "POST", undefined, newCookie)).status, 204);
        assert.equal((await request("/auth/me", "GET", undefined, newCookie)).data.user, null);
        assert.equal((await request("/auth/login", "POST", { email: changed.email, password: changed.newPassword })).status, 200);
    } finally {
        if (server) {
            await new Promise((resolve) => server.close(resolve));
        }
        if (mongoose.connection.readyState === 1 && mongoose.connection.name === testDatabase) {
            await mongoose.connection.dropDatabase();
        }
        await mongoose.disconnect();
    }
});
