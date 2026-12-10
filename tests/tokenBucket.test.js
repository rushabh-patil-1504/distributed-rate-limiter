const Redis = require("ioredis");

const { checkTokenBuckets } = require("../src/algorithms/tokenBucket");

describe("Token Bucket Algorithm", () => {

    let redis;
    let testKey;

    beforeAll(async () => {

        redis = new Redis({
            host: process.env.REDIS_HOST || "127.0.0.1",
            port: Number(process.env.REDIS_PORT) || 6379,
            password: process.env.REDIS_PASSWORD || undefined
        });

        await redis.ping();

    });

    beforeEach(() => {

        testKey = `test:token-bucket:${Date.now()}:${Math.random()}`;

    });

    afterAll(async () => {

        await redis.quit();

    });

    test("should allow requests while tokens are available", async () => {

        const result = await checkTokenBuckets(redis, [
            {
                key: testKey,
                capacity: 3,
                refillRate: 1
            }
        ]);

        expect(result.allowed).toBe(true);
        expect(result.remaining).toBe(2);

    });

    test("should reject requests when bucket is empty", async () => {

        const bucket = {
            key: testKey,
            capacity: 1,
            refillRate: 0.01
        };

        const first = await checkTokenBuckets(redis, [bucket]);

        const second = await checkTokenBuckets(redis, [bucket]);

        expect(first.allowed).toBe(true);
        expect(second.allowed).toBe(false);
        expect(second.retryAfterMs).toBeGreaterThan(0);

    });

    test("should not consume any token when one bucket rejects", async () => {

        const userKey = `${testKey}:user`;
        const routeKey = `${testKey}:route`;

        const userBucket = {
            key: userKey,
            capacity: 3,
            refillRate: 0.01
        };

        const routeBucket = {
            key: routeKey,
            capacity: 1,
            refillRate: 0.01
        };

        await checkTokenBuckets(redis, [userBucket, routeBucket]);

        const result = await checkTokenBuckets(redis, [
            userBucket,
            routeBucket
        ]);

        const userTokens = Number(
            await redis.hget(userKey, "tokens")
        );

        expect(result.allowed).toBe(false);
        expect(userTokens).toBeCloseTo(2, 3);
        await redis.del(userKey, routeKey);

    });

});