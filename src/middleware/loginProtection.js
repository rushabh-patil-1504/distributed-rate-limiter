const {
    checkLoginAttempts,
    recordFailedLogin,
    clearAccountFailures
} = require("../services/loginProtectionService");

function createLoginProtection(redis) {

    return async function loginProtection(req, res, next) {

        try {

            const identifier = (
                req.body.email ||
                req.body.username ||
                ""
            ).trim().toLowerCase();

            const ipAddress = req.ip;

            if (!identifier) {
                return res.status(400).json({
                    success: false,
                    error: {
                        code: "INVALID_LOGIN_IDENTIFIER",
                        message: "Email or username is required."
                    }
                });
            }

            const result = await checkLoginAttempts(redis, {
                identifier,
                ipAddress
            });

            if (!result.allowed) {

                res.setHeader(
                    "Retry-After",
                    result.retryAfter
                );

                return res.status(429).json({
                    success: false,
                    error: {
                        code: "LOGIN_TEMPORARILY_BLOCKED",
                        message: "Too many failed login attempts. Please try again later."
                    },
                    retryAfter: result.retryAfter
                });

            }

            // Provide helpers to the authentication controller.
            req.loginProtection = {

                recordFailure: () =>
                    recordFailedLogin(redis, {
                        identifier,
                        ipAddress
                    }),

                clearAccountFailures: () =>
                    clearAccountFailures(redis, identifier)

            };

            next();

        } catch (error) {

            console.error(
                "Login protection error:",
                error.message
            );

            return res.status(503).json({
                success: false,
                error: {
                    code: "LOGIN_PROTECTION_UNAVAILABLE",
                    message: "Login service temporarily unavailable."
                }
            });

        }

    };

}

module.exports = {
    createLoginProtection
};