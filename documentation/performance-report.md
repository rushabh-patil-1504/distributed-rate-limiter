# Performance Testing Report
## Distributed Rate Limiter

### 1. Introduction

This report documents the performance testing of the Distributed Rate Limiter application using Grafana k6. The objective was to evaluate API response time, throughput, request handling and rate-limiting behavior under different traffic conditions.

### 2. Testing Environment

- Backend: Node.js and Express.js
- Rate Limiting Algorithm: Token Bucket
- Storage: Redis 7
- Load Testing Tool: Grafana k6
- Operating Environment: Windows
- API Port: 5000

### 3. Baseline Load Test

The baseline test evaluated API availability under normal traffic using the health endpoint.

| Metric | Result |
|---|---:|
| Maximum Virtual Users | 5 |
| Total Requests | 101 |
| Average Response Time | 7.22 ms |
| Median Response Time | 7.20 ms |
| p90 Response Time | 8.69 ms |
| p95 Response Time | 9.69 ms |
| Maximum Response Time | 35.19 ms |
| Failed Requests | 0% |
| Throughput | 2.50 requests/sec |

Result: Both configured k6 thresholds passed.

### 4. Burst Load Test

The burst test evaluated the rate-limited API endpoint under increased concurrent traffic.

| Metric | Result |
|---|---:|
| Maximum Virtual Users | 50 |
| Total Requests | 7,922 |
| Rate-Limited Requests | 7,743 |
| Average Response Time | 6.21 ms |
| Median Response Time | 5.89 ms |
| p90 Response Time | 9.02 ms |
| p95 Response Time | 10.25 ms |
| Maximum Response Time | 40.59 ms |
| Failed HTTP Requests | 0% |
| Failed Checks | 0% |
| Throughput | 197.79 requests/sec |

Result: The burst test completed successfully. The application returned rate-limit responses when request limits were exceeded, with zero failed HTTP requests.

### 5. Earlier High-Concurrency Test

An additional test was performed with a maximum of 200 virtual users.

- Total HTTP requests: 27,140
- Rate-limited requests: 27,049
- Average response time: 31.94 ms
- p95 response time: 132.21 ms
- Failed HTTP requests: 0.11%

Connection-refused errors occurred during this run. The test was subsequently repeated with 50 virtual users using direct Node.js startup instead of Nodemon.

The repeated 50-VU test completed without connection failures.

### 6. Conclusion

The baseline and final 50-VU burst tests completed successfully.

The final burst test demonstrated that the rate limiter could process concurrent requests, enforce configured request limits and return valid HTTP responses.

Further testing is required to establish production capacity and evaluate performance at higher concurrency levels.