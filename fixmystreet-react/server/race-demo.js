// Live demo: send several reports of the same pothole at the same moment and
// show they all join one pin. Run while `npm run dev` is up: npm run demo:race
import { randomBytes } from "node:crypto";

const base = process.env.DEMO_URL || "http://localhost:3000";
const count = Number(process.argv[2] || 5);
const spot = { latitude: 20.6742, longitude: -103.4386 };

const email = `demo-${randomBytes(4).toString("hex")}@example.test`;
const register = await fetch(`${base}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Race Demo", email, password: randomBytes(12).toString("hex") })
});
if (!register.ok) {
    throw new Error(`Register failed: ${register.status} ${await register.text()}`);
}
const cookie = register.headers.get("set-cookie").split(";")[0];
const headers = { "Content-Type": "application/json", cookie };

console.log(`Sending ${count} pothole reports at the same spot, all at once...`);
const results = await Promise.all(Array.from({ length: count }, (_, i) =>
    fetch(`${base}/api/reports`, {
        method: "POST",
        headers,
        body: JSON.stringify({ issueType: "Pothole", description: `Report ${i + 1}`, ...spot })
    }).then((res) => res.json())
));

const pinIds = new Set(results.map((result) => result.report.pinId));
console.log(`Reports saved: ${results.length}. Distinct pins: ${pinIds.size}.`);
console.log(pinIds.size === 1 ? "One pin, as expected." : "More than one pin: the race got through.");

// Clean up so the map doesn't keep the demo pin.
for (const result of results) {
    await fetch(`${base}/api/reports/${result.report.id}`, { method: "DELETE", headers });
}
