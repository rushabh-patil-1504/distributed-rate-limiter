const Redis = require("ioredis");

const redis = new Redis({
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: Number(process.env.REDIS_PORT) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,

    lazyConnect: true,
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
});

redis.on("connect", () => {
    console.log("Redis: Connecting...");
});

redis.on("ready", () => {
    console.log("Redis: Connection established successfully.");
});

redis.on("error", (error) => {
    console.error("Redis Connection Error:", error.message);
});

redis.on("close", () => {
    console.log("Redis connection closed.");
});

const connectRedis = async () => {
    try {
        await redis.connect();

        const response = await redis.ping();

        if (response !== "PONG") {
            throw new Error("Redis health check failed");
        }

        console.log("Redis Health Check:", response);

        return true;

    } catch (error) {
        console.error("Failed to connect to Redis:", error.message);
        throw error;
    }
};

module.exports = {
    redis,
    connectRedis,
};