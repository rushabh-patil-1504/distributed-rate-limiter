const Redis = require("ioredis");
const config = require("./validateEnv");

const redis = new Redis({
    host: config.REDIS_HOST,
    port: config.REDIS_PORT,
    password: config.REDIS_PASSWORD || undefined,

    lazyConnect: true,

    connectTimeout: config.REDIS_CONNECT_TIMEOUT_MS,
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,

    retryStrategy(times) {
        if (times > config.REDIS_MAX_RETRIES) {
            console.error("Redis maximum reconnection attempts reached.");
            return null;
        }

        return Math.min(
            times * config.REDIS_RETRY_DELAY_MS,
            2000
        );
    }
});

// Redis connection events
redis.on("connect", () => {
    console.log("Redis connected successfully.");
});

redis.on("ready", () => {
    console.log("Redis is ready.");
});

redis.on("error", (error) => {
    console.error("Redis connection error:", error.message);
});

redis.on("close", () => {
    console.log("Redis connection closed.");
});

// Connect to Redis
async function connectRedis() {
    try {
        if (redis.status === "wait") {
            await redis.connect();
        }

        await redis.ping();

        console.log("Redis health check successful.");

    } catch (error) {
        console.error("Failed to connect to Redis:", error.message);
        throw error;
    }
}

module.exports = {
    redis,
    connectRedis
};