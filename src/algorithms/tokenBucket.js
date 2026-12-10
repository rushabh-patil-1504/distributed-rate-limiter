const TOKEN_BUCKET_SCRIPT = `
local keyCount = #KEYS

local time = redis.call('TIME')
local now = (tonumber(time[1]) * 1000) + math.floor(tonumber(time[2]) / 1000)

local buckets = {}
local allowed = 1
local retryAfter = 0
local minimumTokens = math.huge

-- First phase: Calculate every bucket without consuming tokens.
for i = 1, keyCount do

    local key = KEYS[i]

    local capacity = tonumber(ARGV[(i - 1) * 2 + 1])
    local refillRate = tonumber(ARGV[(i - 1) * 2 + 2])

    if not capacity or not refillRate or capacity < 1 or refillRate <= 0 then
        return redis.error_reply('Invalid token bucket configuration')
    end

    local storedTokens = tonumber(redis.call('HGET', key, 'tokens'))
    local lastRefill = tonumber(redis.call('HGET', key, 'updatedAtMs'))

    if not storedTokens then
        storedTokens = capacity
    end

    if not lastRefill then
        lastRefill = now
    end

    local elapsed = math.max(0, now - lastRefill)

    local refill = (elapsed / 1000) * refillRate

    local currentTokens = math.min(capacity, storedTokens + refill)

    if currentTokens < 1 then

        allowed = 0

        local waitTime = math.ceil(((1 - currentTokens) / refillRate) * 1000)

        retryAfter = math.max(retryAfter, waitTime)

    end

    minimumTokens = math.min(minimumTokens, currentTokens)

    buckets[i] = {
        key = key,
        tokens = currentTokens,
        capacity = capacity,
        refillRate = refillRate
    }

end

-- Second phase: Consume tokens only if every bucket allows the request.
for i = 1, keyCount do

    local bucket = buckets[i]

    local remainingTokens = bucket.tokens

    if allowed == 1 then
        remainingTokens = remainingTokens - 1
    end

    local ttl = math.max(1, math.ceil((bucket.capacity / bucket.refillRate) * 1000))

    redis.call(
        'HSET',
        bucket.key,
        'tokens', remainingTokens,
        'updatedAtMs', now
    )

    redis.call('PEXPIRE', bucket.key, ttl)

end

if allowed == 1 then
    minimumTokens = minimumTokens - 1
end

return {
    allowed,
    retryAfter,
    math.floor(minimumTokens)
}`
;

async function checkTokenBuckets(redis, buckets) {

    if (!Array.isArray(buckets) || buckets.length === 0) {
        throw new Error("At least one token bucket is required");
    }

    const keys = [];
    const args = [];

    for (const bucket of buckets) {

        if (
            !bucket.key ||
            !Number.isFinite(bucket.capacity) ||
            !Number.isFinite(bucket.refillRate) ||
            bucket.capacity < 1 ||
            bucket.refillRate <= 0
        ) {
            throw new Error("Invalid token bucket configuration");
        }

        keys.push(bucket.key);

        args.push(
            String(bucket.capacity),
            String(bucket.refillRate)
        );
    }

    const result = await redis.eval(
        TOKEN_BUCKET_SCRIPT,
        keys.length,
        ...keys,
        ...args
    );

    return {
        allowed: Number(result[0]) === 1,
        retryAfterMs: Number(result[1]),
        remaining: Number(result[2])
    };
}

module.exports = {
    checkTokenBuckets
};