require("dotenv").config();

const express = require("express");
const { redis, connectRedis } = require("./config/redis");

const app = express();

app.use(express.json());

// Home Route
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Distributed Rate Limiter API is running",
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
                redis: redisStatus === "PONG" ? "connected" : "disconnected",
            },
        });

    } catch (error) {
        res.status(503).json({
            success: false,
            message: "Redis connection is unavailable",
        });
    }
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