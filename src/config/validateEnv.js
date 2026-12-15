require("dotenv").config();

function getNumber(name, defaultValue, minimum = 1) {
    const rawValue = process.env[name];

    const value = rawValue === undefined || rawValue === ""
        ? defaultValue
        : Number(rawValue);

    if (!Number.isFinite(value) || value < minimum) {
        throw new Error(
            `Invalid environment variable: ${name}. Expected a number >= ${minimum}.`
        );
    }

    return value;
}

const config = {
    PORT: getNumber("PORT", 5000),
    NODE_ENV: process.env.NODE_ENV || "development",

    REDIS_HOST: process.env.REDIS_HOST || "127.0.0.1",
    REDIS_PORT: getNumber("REDIS_PORT", 6379),
    REDIS_PASSWORD: process.env.REDIS_PASSWORD || "",
    REDIS_CONNECT_TIMEOUT_MS: getNumber("REDIS_CONNECT_TIMEOUT_MS", 5000),
REDIS_MAX_RETRIES: getNumber("REDIS_MAX_RETRIES", 5),
REDIS_RETRY_DELAY_MS: getNumber("REDIS_RETRY_DELAY_MS", 200),
TRUST_PROXY_HOPS: getNumber("TRUST_PROXY_HOPS", 0, 0),
    DEFAULT_CAPACITY: getNumber("DEFAULT_CAPACITY", 100),
    DEFAULT_REFILL_RATE: getNumber("DEFAULT_REFILL_RATE", 10, 0.001),

    USER_CAPACITY: getNumber("USER_CAPACITY", 60),
    USER_REFILL_RATE: getNumber("USER_REFILL_RATE", 1, 0.001),

    IP_CAPACITY: getNumber("IP_CAPACITY", 100),
    IP_REFILL_RATE: getNumber("IP_REFILL_RATE", 2, 0.001),
 
    LOGIN_MAX_ATTEMPTS: getNumber("LOGIN_MAX_ATTEMPTS", 5),
    LOGIN_WINDOW_SECONDS: getNumber("LOGIN_WINDOW_SECONDS", 900)
   
};

const validEnvironments = ["development", "production", "test"];

if (!validEnvironments.includes(config.NODE_ENV)) {
    throw new Error(
        "NODE_ENV must be development, production, or test."
    );
}

module.exports = config;