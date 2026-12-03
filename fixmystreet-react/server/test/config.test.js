import assert from "node:assert/strict";
import { test } from "node:test";
import { readConfig } from "../config.js";

const secret = "a".repeat(32);

test("development needs only a long enough secret", () => {
    const config = readConfig(true, { SESSION_SECRET: secret });
    assert.equal(config.port, 3000);
    assert.equal(config.trustProxy, 0);
    assert.equal(config.pinRadius, 35);
    assert.throws(() => readConfig(true, { SESSION_SECRET: "short" }), /SESSION_SECRET/);
});

test("production requires an HTTPS origin", () => {
    assert.throws(() => readConfig(false, { SESSION_SECRET: secret }), /APP_ORIGIN/);
    assert.throws(() => readConfig(false, { SESSION_SECRET: secret, APP_ORIGIN: "http://example.com" }), /APP_ORIGIN/);
    const config = readConfig(false, { SESSION_SECRET: secret, APP_ORIGIN: "https://example.com/path" });
    assert.equal(config.appOrigin, "https://example.com");
});

test("Render defaults to one proxy hop and TRUST_PROXY must be valid", () => {
    const render = { SESSION_SECRET: secret, RENDER: "true", RENDER_EXTERNAL_URL: "https://app.onrender.com" };
    assert.equal(readConfig(false, render).trustProxy, 1);
    assert.equal(readConfig(false, { ...render, TRUST_PROXY: "2" }).trustProxy, 2);
    assert.throws(() => readConfig(false, { ...render, TRUST_PROXY: "-1" }), /TRUST_PROXY/);
});
