const earthRadiusMeters = 6371008.8;

function radians(degrees) {
    return degrees * Math.PI / 180;
}

// The Haversine formula calculates the distance along Earth's surface.
export function distanceInMeters(first, second) {
    const latitudeDifference = radians(second.latitude - first.latitude);
    const longitudeDifference = radians(second.longitude - first.longitude);
    const a = Math.sin(latitudeDifference / 2) ** 2
        + Math.cos(radians(first.latitude)) * Math.cos(radians(second.latitude))
        * Math.sin(longitudeDifference / 2) ** 2;

    return 2 * earthRadiusMeters * Math.asin(Math.sqrt(Math.min(1, a)));
}

export function findNearestPin(pins, location, radius) {
    let nearest = null;
    let nearestDistance = Infinity;

    for (const pin of pins) {
        const distance = distanceInMeters(location, pin.location);
        if (distance <= radius && distance < nearestDistance) {
            nearest = pin;
            nearestDistance = distance;
        }
    }

    return nearest;
}

export function getPinRadius(value = process.env.PIN_RADIUS_METERS) {
    let radius = 35;
    if (value !== undefined && value !== "") {
        radius = Number(value);
    }
    if (!Number.isFinite(radius) || radius < 20 || radius > 50) {
        throw new Error("PIN_RADIUS_METERS must be between 20 and 50.");
    }
    return radius;
}
