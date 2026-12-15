import http from "k6/http";
import { check, sleep } from "k6";
import { Counter } from "k6/metrics";

// Custom metric to count rate-limited requests
const rateLimitedRequests = new Counter("rate_limited_requests");

export const options = {

    stages: [
        { duration: "10s", target: 10 },
        { duration: "10s", target: 25 },
        { duration: "10s", target: 50 },
        { duration: "10s", target: 0 }
    ],

    thresholds: {
        http_req_duration: ["p(95)<1000"],
        checks: ["rate>0.95"]
    }
};

const BASE_URL = __ENV.BASE_URL || "http://localhost:5000";

// Treat HTTP 429 as an expected rate-limit response.
http.setResponseCallback(http.expectedStatuses(200, 429));

export default function () {

    const response = http.get(`${BASE_URL}/api/demo`);

    if (response.status === 429) {
        rateLimitedRequests.add(1);
    }

   check(response, {
    "request allowed or rate limited": (r) =>
        r.status === 200 || r.status === 429,

    "response time below 1000ms": (r) =>
        r.timings.duration < 1000,

    "server returned a valid HTTP response": (r) =>
        r.status !== 0
});
    sleep(0.1);
}