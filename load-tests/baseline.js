import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
    stages: [
        { duration: "10s", target: 2 },
        { duration: "20s", target: 5 },
        { duration: "10s", target: 0 }
    ],

    thresholds: {
        http_req_duration: ["p(95)<500"],
        http_req_failed: ["rate<0.01"]
    }
};

const BASE_URL = __ENV.BASE_URL || "http://localhost:5000";

export default function () {

    const response = http.get(`${BASE_URL}/health`);

    check(response, {
        "status is 200": (r) => r.status === 200,
        "response time below 500ms": (r) => r.timings.duration < 500
    });

    sleep(1);
}