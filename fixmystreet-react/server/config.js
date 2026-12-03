import { getPinRadius } from "./services/distance.js";

// Read settings from the environment and stop early if any are missing or invalid.
export function readConfig(dev, env = process.env) {
    const production = !dev;
    const sessionSecret = env.SESSION_SECRET;
    const port = Number(env.PORT || 3000);

    // Render forwards HTTPS requests through one trusted proxy.
    const defaultProxyHops = production && env.RENDER === "true" ? 1 : 0;
    const trustProxy = Number(env.TRUST_PROXY || defaultProxyHops);

    const publicUrl = env.APP_ORIGIN || env.RENDER_EXTERNAL_URL;
    const appOrigin = publicUrl ? new URL(publicUrl).origin : undefined;

    if (!sessionSecret || sessionSecret.trim().length < 32) {
        throw new Error("Set SESSION_SECRET to a random value of at least 32 characters.");
    }
    if (production && !appOrigin?.startsWith("https://")) {
        throw new Error("Set APP_ORIGIN to the public HTTPS address in production.");
    }
    if (!Number.isInteger(trustProxy) || trustProxy < 0) {
        throw new Error("TRUST_PROXY must be a non-negative number of trusted proxy hops.");
    }

    return { production, sessionSecret, port, trustProxy, appOrigin, pinRadius: getPinRadius(env.PIN_RADIUS_METERS ?? "") };
}
