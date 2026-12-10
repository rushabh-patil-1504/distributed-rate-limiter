const { checkRequestLimit } = require("../services/rateLimitService");

function createRateLimiter(redis) {

    return async function rateLimiter(req, res, next) {

        try {

            const userId = req.user?.id || req.user?.userId || null;

            const ipAddress = req.ip;

            const route = req.baseUrl +
                (req.route?.path || req.path);

            const result = await checkRequestLimit(redis, {
                userId,
                ipAddress,
                route
            });

            res.setHeader(
                "X-RateLimit-Remaining",
                result.remaining
            );

            if (!result.allowed) {

                const retryAfterSeconds = Math.max(
                    1,
                    Math.ceil(result.retryAfterMs / 1000)
                );

                res.setHeader(
                    "Retry-After",
                    retryAfterSeconds
                );

                return res.status(429).json({

                    success: false,

                    error: {
                        code: "RATE_LIMIT_EXCEEDED",
                        message: "Too many requests. Please try again later."
                    },

                    retryAfter: retryAfterSeconds

                });

            }

            next();

        } catch (error) {

            console.error("Rate limiter error:", error.message);

            // Fail closed: reject requests if Redis is unavailable.
            return res.status(503).json({

                success: false,

                error: {
                    code: "RATE_LIMITER_UNAVAILABLE",
                    message: "Service temporarily unavailable."
                }

            });

        }

    };

}

module.exports = {
    createRateLimiter
};