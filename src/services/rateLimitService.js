const crypto = require("crypto");

const { checkTokenBuckets } = require("../algorithms/tokenBucket");

function hashIdentifier(value) {
    return crypto
        .createHash("sha256")
        .update(String(value))
        .digest("hex");
}

async function checkRequestLimit(redis, {
    userId,
    ipAddress,
    route
}) {

    if (!ipAddress || !route) {
        throw new Error("IP address and route are required");
    }

    const buckets = [];

    // User-based limit
    if (userId !== undefined && userId !== null) {

        buckets.push({
            key: `rate_limit:user:${hashIdentifier(userId)}`,
            capacity: Number(process.env.USER_CAPACITY || 60),
            refillRate: Number(process.env.USER_REFILL_RATE || 1)
        });

    }

    // IP-based limit
    buckets.push({
        key: `rate_limit:ip:${hashIdentifier(ipAddress)}`,
        capacity: Number(process.env.IP_CAPACITY || 100),
        refillRate: Number(process.env.IP_REFILL_RATE || 2)
    });

    // Route-based limit
    buckets.push({
        key: `rate_limit:route:${hashIdentifier(route)}`,
        capacity: Number(process.env.DEFAULT_CAPACITY || 100),
        refillRate: Number(process.env.DEFAULT_REFILL_RATE || 10)
    });

    return checkTokenBuckets(redis, buckets);
}

module.exports = {
    checkRequestLimit
};