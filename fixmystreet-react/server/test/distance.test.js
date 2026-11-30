import assert from "node:assert/strict";
import { test } from "node:test";
import { distanceInMeters, findNearestPin, getPinRadius } from "../services/distance.js";

test("the nearest pin wins within the meter limit, including the boundary", () => {
    const origin = { latitude: 20.6742, longitude: -103.4386 };
    const closer = { id: "closer", location: { ...origin, latitude: 20.67438 } };
    const farther = { id: "farther", location: { ...origin, latitude: 20.67448 } };

    assert.equal(Math.round(distanceInMeters(origin, closer.location)), 20);
    assert.equal(Math.round(distanceInMeters(origin, farther.location)), 31);
    assert.equal(findNearestPin([farther, closer], origin, 35), closer);
    assert.equal(findNearestPin([farther], origin, 20), null);
    assert.equal(findNearestPin([closer], origin, distanceInMeters(origin, closer.location)), closer);
});

test("the radius defaults to 35 meters and can be set between 20 and 50", () => {
    assert.equal(getPinRadius(""), 35);
    assert.equal(getPinRadius("20"), 20);
    assert.equal(getPinRadius("50"), 50);
    assert.throws(() => getPinRadius("0"));
    assert.throws(() => getPinRadius("51"));
    assert.throws(() => getPinRadius("invalid"));
});
