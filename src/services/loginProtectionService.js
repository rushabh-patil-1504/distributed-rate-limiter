
const crypto = require("crypto");

function hashIdentifier(value) {
    return crypto
        .createHash("sha256")
        .update(String(value).trim().toLowerCase())
        .digest("hex");
}

// Check whether the account or IP has exceeded its limit.
const CHECK_LOGIN_SCRIPT = `
local accountAttempts = tonumber(redis.call('GET', KEYS[1]) or '0')
local ipAttempts = tonumber(redis.call('GET', KEYS[2]) or '0')

local maxAttempts = tonumber(ARGV[1])

local retryAfter = 0

if accountAttempts >= maxAttempts then
    retryAfter = math.max(retryAfter, tonumber(redis.call('TTL', KEYS[1])))
end

if ipAttempts >= maxAttempts then
    retryAfter = math.max(retryAfter, tonumber(redis.call('TTL', KEYS[2])))
end

if accountAttempts >= maxAttempts or ipAttempts >= maxAttempts then
    return {0, math.max(retryAfter, 1), accountAttempts, ipAttempts}
end

return {1, 0, accountAttempts, ipAttempts}
`;

// Atomically increment both failed-attempt counters.
const RECORD_FAILURE_SCRIPT = `
local accountCount = redis.call('INCR', KEYS[1])
local ipCount = redis.call('INCR', KEYS[2])

local window = tonumber(ARGV[1])

if accountCount == 1 then
    redis.call('EXPIRE', KEYS[1], window)
end

if ipCount == 1 then
    redis.call('EXPIRE', KEYS[2], window)
end

return {accountCount, ipCount}
`;

function getLoginKeys(identifier, ipAddress) {

    const accountHash = hashIdentifier(identifier);
    const ipHash = hashIdentifier(ipAddress);

    return [
        `login:failed:account:${accountHash}`,
        `login:failed:ip:${ipHash}`
    ];
}

async function checkLoginAttempts(redis, {
    identifier,
    ipAddress
}) {

    if (!identifier || !ipAddress) {
        throw new Error("Identifier and IP address are required");
    }

    const maxAttempts = Number(
        process.env.LOGIN_MAX_ATTEMPTS || 5
    );

    const keys = getLoginKeys(identifier, ipAddress);

    const result = await redis.eval(
        CHECK_LOGIN_SCRIPT,
        2,
        ...keys,
        String(maxAttempts)
    );

    return {
        allowed: Number(result[0]) === 1,
        retryAfter: Number(result[1]),
        accountAttempts: Number(result[2]),
        ipAttempts: Number(result[3])
    };
}

async function recordFailedLogin(redis, {
    identifier,
    ipAddress
}) {

    if (!identifier || !ipAddress) {
        throw new Error("Identifier and IP address are required");
    }

    const windowSeconds = Number(
        process.env.LOGIN_WINDOW_SECONDS || 900
    );

    const keys = getLoginKeys(identifier, ipAddress);

    const result = await redis.eval(
        RECORD_FAILURE_SCRIPT,
        2,
        ...keys,
        String(windowSeconds)
    );

    return {
        accountAttempts: Number(result[0]),
        ipAttempts: Number(result[1])
    };
}

// Clear only the account counter after successful authentication.
async function clearAccountFailures(redis, identifier) {

    if (!identifier) {
        throw new Error("Account identifier is required");
    }

    const accountKey =
        `login:failed:account:${hashIdentifier(identifier)}`;

    await redis.del(accountKey);
}

module.exports = {
    checkLoginAttempts,
    recordFailedLogin,
    clearAccountFailures
};