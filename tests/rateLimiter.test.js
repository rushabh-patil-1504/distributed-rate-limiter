require("dotenv").config();

const express = require("express");
const request = require("supertest");
const Redis = require("ioredis");

const { createRateLimiter } = require("../src/middleware/rateLimiter");

describe("Rate Limiter Middleware", () => {

    let redis;

    beforeAll(async () => {

        redis = new Redis({
            host: process.env.REDIS_HOST || "127.0.0.1",
            port: Number(process.env.REDIS_PORT) || 6379,
            password: process.env.REDIS_PASSWORD || undefined
        });

        await redis.ping();

    });

    afterAll(async () => {

        await redis.quit();

    });
    beforeEach(async () => {
    await redis.flushdb();
});

    test("should allow requests within the rate limit", async () => {

        process.env.DEFAULT_CAPACITY = "2";
        process.env.DEFAULT_REFILL_RATE = "0.001";

        process.env.IP_CAPACITY = "2";
        process.env.IP_REFILL_RATE = "0.001";

        const app = express();

        app.set("trust proxy", true);

        const limiter = createRateLimiter(redis);

        app.use("/api", limiter);

        app.get("/api/test-allowed", (req, res) => {
            res.status(200).json({
                success: true,
                message: "Request allowed"
            });
        });

        const ip = "192.0.2.101";

        const first = await request(app)
            .get("/api/test-allowed")
            .set("X-Forwarded-For", ip);

        const second = await request(app)
            .get("/api/test-allowed")
            .set("X-Forwarded-For", ip);

        expect(first.status).toBe(200);
        expect(second.status).toBe(200);

    });

    test("should reject requests after the rate limit is exceeded", async () => {

        process.env.DEFAULT_CAPACITY = "2";
        process.env.DEFAULT_REFILL_RATE = "0.001";

        process.env.IP_CAPACITY = "2";
        process.env.IP_REFILL_RATE = "0.001";

        const app = express();

        app.set("trust proxy", true);

        const limiter = createRateLimiter(redis);

        app.use("/api", limiter);

        app.get("/api/test-blocked", (req, res) => {
            res.status(200).json({
                success: true
            });
        });

        const ip = "192.0.2.102";

        await request(app)
            .get("/api/test-blocked")
            .set("X-Forwarded-For", ip);

        await request(app)
            .get("/api/test-blocked")
            .set("X-Forwarded-For", ip);

        const third = await request(app)
            .get("/api/test-blocked")
            .set("X-Forwarded-For", ip);

        expect(third.status).toBe(429);

        expect(third.body.error.code).toBe(
            "RATE_LIMIT_EXCEEDED"
        );

        expect(third.headers["retry-after"]).toBeDefined();

    });

    test("should return 503 when Redis is unavailable", async () => {

        const unavailableRedis = {
            eval: jest.fn().mockRejectedValue(
                new Error("Redis connection failed")
            )
        };

        const app = express();

        app.use(
            "/api",
            createRateLimiter(unavailableRedis)
        );

        app.get("/api/test-error", (req, res) => {
            res.status(200).json({
                success: true
            });
        });

        const response = await request(app)
            .get("/api/test-error");

        expect(response.status).toBe(503);

        expect(response.body.error.code).toBe(
            "RATE_LIMITER_UNAVAILABLE"
        );

    });

});