require("dotenv").config();

const express = require("express");
const request = require("supertest");
const Redis = require("ioredis");

const {
    checkLoginAttempts,
    recordFailedLogin,
    clearAccountFailures
} = require("../src/services/loginProtectionService");

const {
    createLoginProtection
} = require("../src/middleware/loginProtection");

describe("Login Brute-Force Protection", () => {

    let redis;

    beforeAll(async () => {

        redis = new Redis({
            host: process.env.REDIS_HOST || "127.0.0.1",
            port: Number(process.env.REDIS_PORT) || 6379,
            password: process.env.REDIS_PASSWORD || undefined
        });

        await redis.ping();

    });

  beforeEach(async () => {
    process.env.LOGIN_MAX_ATTEMPTS = "5";
    process.env.LOGIN_WINDOW_SECONDS = "900";

    await redis.flushdb();
});

    afterAll(async () => {
        await redis.quit();
    });

    test("should track five failed login attempts and block further attempts", async () => {

        const identifier = `test-${Date.now()}-${Math.random()}@example.com`;
        const ipAddress = "203.0.113.10";

        for (let i = 0; i < 5; i++) {

            await recordFailedLogin(redis, {
                identifier,
                ipAddress
            });

        }

        const result = await checkLoginAttempts(redis, {
            identifier,
            ipAddress
        });

        expect(result.allowed).toBe(false);
        expect(result.accountAttempts).toBe(5);
        expect(result.ipAttempts).toBe(5);
        expect(result.retryAfter).toBeGreaterThan(0);

    });

    test("should clear account failures after successful authentication", async () => {

        const identifier = `success-${Date.now()}@example.com`;
        const ipAddress = "203.0.113.20";

        for (let i = 0; i < 3; i++) {

            await recordFailedLogin(redis, {
                identifier,
                ipAddress
            });

        }

        await clearAccountFailures(redis, identifier);

        const result = await checkLoginAttempts(redis, {
            identifier,
            ipAddress: "203.0.113.21"
        });

        expect(result.allowed).toBe(true);
        expect(result.accountAttempts).toBe(0);

    });

    test("should return HTTP 429 when login attempts exceed the limit", async () => {

        const identifier = `blocked-${Date.now()}@example.com`;
        const ipAddress = "203.0.113.30";

        for (let i = 0; i < 5; i++) {

            await recordFailedLogin(redis, {
                identifier,
                ipAddress
            });

        }

        const app = express();

        app.use(express.json());

        app.set("trust proxy", true);

        app.post(
            "/login",
            createLoginProtection(redis),
            (req, res) => {
                res.status(200).json({
                    success: true
                });
            }
        );

        const response = await request(app)
            .post("/login")
            .set("X-Forwarded-For", ipAddress)
            .send({
                email: identifier,
                password: "wrong-password"
            });

        expect(response.status).toBe(429);

        expect(response.body.error.code).toBe(
            "LOGIN_TEMPORARILY_BLOCKED"
        );

        expect(response.headers["retry-after"]).toBeDefined();

    });

    test("should return HTTP 503 when Redis is unavailable", async () => {

        const unavailableRedis = {
            eval: jest.fn().mockRejectedValue(
                new Error("Redis connection failed")
            )
        };

        const app = express();

        app.use(express.json());

        app.post(
            "/login",
            createLoginProtection(unavailableRedis),
            (req, res) => {
                res.status(200).json({
                    success: true
                });
            }
        );

        const response = await request(app)
            .post("/login")
            .send({
                email: "test@example.com",
                password: "test-password"
            });

        expect(response.status).toBe(503);

        expect(response.body.error.code).toBe(
            "LOGIN_PROTECTION_UNAVAILABLE"
        );

    });

});