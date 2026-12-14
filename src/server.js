
require("./config/validateEnv");

const express = require("express");
const config = require("./config/validateEnv");
const helmet = require("helmet");
const { redis, connectRedis } = require("./config/redis");

const { createRateLimiter } = require("./middleware/rateLimiter");

const app = express();
// Configure trusted proxy hops
app.set("trust proxy", config.TRUST_PROXY_HOPS);

app.use(helmet());

app.use(express.json());
// Handle malformed JSON requests
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        return res.status(400).json({
            success: false,
            error: {
                code: "INVALID_JSON",
                message: "Request contains invalid JSON."
            }
        });
    }

    next(err);
});

// Home Route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Distributed Rate Limiter API is running"
    });
});

// Redis Health Check
app.get("/health", async (req, res) => {
    try {
        const redisStatus = await redis.ping();

        res.status(200).json({
            success: true,
            message: "Application is healthy",
            services: {
                server: "running",
                redis: redisStatus === "PONG"
                    ? "connected"
                    : "disconnected"
            }
        });

    } catch (error) {
        res.status(503).json({
            success: false,
            message: "Redis connection is unavailable"
        });
    }
});

// Apply Rate Limiting to API Routes
app.use("/api", createRateLimiter(redis));

// Demo API Route
app.get("/api/demo", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Request successful. Rate limit not exceeded."
    });
});

// Start Application
const startServer = async () => {
    try {
        await connectRedis();

        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();

// Graceful Shutdown
process.on("SIGINT", async () => {
    console.log("Shutting down server...");

    await redis.quit();

    process.exit(0);
});

module.exports = app;