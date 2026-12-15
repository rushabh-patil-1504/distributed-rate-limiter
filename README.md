# 🚀 Distributed Rate Limiter

<p align="center">
  <strong>A scalable API rate-limiting system built with Node.js, Express, Redis, and the Token Bucket algorithm.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-24-green?logo=node.js" alt="Node.js">
  <img src="https://img.shields.io/badge/Express.js-Backend-black?logo=express" alt="Express">
  <img src="https://img.shields.io/badge/Redis-Storage-red?logo=redis" alt="Redis">
  <img src="https://img.shields.io/badge/Docker-Containerized-blue?logo=docker" alt="Docker">
  <img src="https://img.shields.io/badge/Testing-Jest%20%7C%20Supertest-brightgreen" alt="Testing">
  <img src="https://img.shields.io/badge/Load%20Testing-k6-7D64FF?logo=k6" alt="k6">
</p>

---

## 📌 Overview

The **Distributed Rate Limiter** is a backend system designed to protect public APIs from excessive traffic, abuse, and brute-force login attempts.

It uses the **Token Bucket algorithm** with Redis and atomic Lua scripts to control incoming requests efficiently, even when multiple requests arrive concurrently.

The system supports rate limits based on:

- 👤 Individual users
- 🌐 IP addresses
- 🔗 API routes

It also includes login protection, environment-based configuration, automated testing, and performance benchmarking.

---

## ✨ Key Features

| Feature | Description |
|---|---|
| ⚡ Token Bucket | Controls request frequency using token-based limits. |
| 🌐 Distributed Limiting | Uses shared Redis storage for rate-limit state. |
| 👤 User-Based Limits | Applies limits to individual users. |
| 🔒 IP-Based Limits | Prevents excessive requests from individual IP addresses. |
| 🔗 Route-Based Limits | Configures request limits for API routes. |
| 🛡️ Login Protection | Protects login endpoints against brute-force attempts. |
| ⚙️ Configurable Limits | Controls capacities and refill rates through environment variables. |
| 🔄 Atomic Operations | Uses Redis Lua scripts to prevent race conditions. |
| 🧪 Automated Testing | Uses Jest and Supertest. |
| 📊 Load Testing | Uses Grafana k6 to evaluate performance. |
| 🛡️ Security Hardening | Includes Helmet, input validation, and error handling. |

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Client Requests] --> B[Load Balancer / Express Server]
    B --> C[Security Middleware]
    C --> D[Rate Limiter Middleware]

    D --> E[Rate Limit Service]
    E --> F[Redis]

    F --> G[Atomic Lua Script]
    G --> H{Tokens Available?}

    H -->|Yes| I[Allow Request]
    H -->|No| J[Return HTTP 429]

    I --> K[API Response]
    J --> L[Retry-After Header]
```

### Request Processing

1. A client sends an API request.
2. Express receives and processes the request.
3. Security middleware applies the configured protections.
4. Rate limiter identifies the user, IP address, and route.
5. Redis checks the corresponding token buckets.
6. Lua scripts perform the rate-limit operation atomically.
7. The server either allows the request or returns HTTP `429 Too Many Requests`.

---

## ⚙️ Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| Express.js | REST API framework |
| Redis | Fast in-memory data storage |
| ioredis | Redis client |
| Lua | Atomic rate-limit operations |
| Docker | Redis containerization |
| Jest | Unit and integration testing |
| Supertest | HTTP endpoint testing |
| Grafana k6 | Performance and load testing |
| Git & GitHub | Version control |

---

## 🧠 Rate Limiting Algorithm

### Token Bucket Algorithm

The project implements the Token Bucket algorithm.

Each bucket maintains:

- **Capacity:** Maximum number of tokens.
- **Current Tokens:** Available request allowance.
- **Refill Rate:** Number of tokens added per second.
- **Updated Timestamp:** Last token-refill calculation time.

### How It Works

```text
          Incoming Request
                 |
                 v
          Check Token Bucket
                 |
                 v
          Refill Available Tokens
                 |
                 v
          Are Tokens Available?
             /          \
           YES           NO
            |             |
            v             v
       Consume Token   Reject Request
            |             |
            v             v
       Allow Request   HTTP 429
```

### Why Redis Lua?

Redis Lua scripts execute the token-checking and consumption logic atomically.

This helps prevent multiple concurrent requests from consuming the same available tokens.

---

## 🔐 Login Brute-Force Protection

The system includes a login protection mechanism that tracks failed login attempts using account identifiers and IP addresses.

**Default configuration:**

| Setting | Value |
|---|---:|
| Maximum Login Attempts | 5 |
| Login Time Window | 900 seconds |
| Blocked Response | HTTP 429 |

### Protection Workflow

1. Receive a login attempt.
2. Check account and IP attempt counters.
3. Reject requests when configured limits are exceeded.
4. Record unsuccessful authentication attempts.
5. Clear the account failure counter after successful authentication.

---

## 📊 Performance Testing

Performance testing was conducted using **Grafana k6**.

### Baseline Test

| Metric | Result |
|---|---:|
| Virtual Users | 5 |
| Total Requests | 101 |
| Average Response Time | 7.22 ms |
| Median Response Time | 7.20 ms |
| P95 Response Time | 9.69 ms |
| Failed Requests | 0% |

### Burst Load Test

| Metric | Result |
|---|---:|
| Virtual Users | 50 |
| Total Requests | 7,922 |
| Throughput | 197.79 req/sec |
| Average Response Time | 6.21 ms |
| Median Response Time | 5.89 ms |
| P95 Response Time | 10.25 ms |
| Maximum Response Time | 40.59 ms |
| Failed Requests | 0% |
| Rate-Limited Requests | 7,743 |

### Performance Summary

The 50-VU burst test completed with:

- 0% failed HTTP requests.
- 100% successful k6 checks.
- 10.25 ms P95 response time.
- Approximately 197.79 requests per second.

**Note:** These are local benchmark results, not guaranteed production capacity. The baseline and burst tests used different endpoints, so they should not be interpreted as a controlled before-and-after comparison.

---

## 📈 Scalability — 10× Growth Strategy

The proposed architecture supports future growth through:

- Multiple Node.js application instances.
- Load balancing.
- Shared Redis infrastructure.
- Redis replication and failover.
- Monitoring and performance alerts.
- Horizontal application scaling.

The preliminary 10× throughput planning target is approximately **1,978 requests per second**, based on the observed local burst-test throughput.

This is a planning target and requires further distributed load testing.

---

## 📂 Project Structure

```text
distributed-rate-limiter/
│
├── src/
│   ├── algorithms/
│   │   └── tokenBucket.js
│   │
│   ├── config/
│   │   ├── redis.js
│   │   └── validateEnv.js
│   │
│   ├── middleware/
│   │   ├── rateLimiter.js
│   │   ├── loginProtection.js
│   │   └── validateInput.js
│   │
│   ├── services/
│   │   ├── rateLimitService.js
│   │   └── loginProtectionService.js
│   │
│   └── server.js
│
├── tests/
│
├── load-tests/
│   ├── baseline.js
│   ├── burst-test.js
│   └── results/
│
├── documentation/
│   ├── system-design.md
│   ├── performance-report.md
│   └── scaling-architecture.md
│   
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

---

## 🚀 Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Docker Desktop
- Git
- Grafana k6 (for load testing)

### 1. Clone the Repository

```bash
git clone https://github.com/rushabh-patil-1504/distributed-rate-limiter.git
```

### 2. Navigate to the Project

```bash
cd distributed-rate-limiter
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root using `.env.example` as a reference.

Example configuration:

```env
PORT=5000
NODE_ENV=development

REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=

DEFAULT_CAPACITY=100
DEFAULT_REFILL_RATE=10

USER_CAPACITY=60
USER_REFILL_RATE=1

IP_CAPACITY=100
IP_REFILL_RATE=2

LOGIN_MAX_ATTEMPTS=5
LOGIN_WINDOW_SECONDS=900

TRUST_PROXY_HOPS=0
REDIS_CONNECT_TIMEOUT_MS=5000
REDIS_MAX_RETRIES=5
REDIS_RETRY_DELAY_MS=200
```

### 5. Start Redis Using Docker

```bash
docker run -d --name rate-limiter-redis -p 6379:6379 redis:7-alpine
```

If the container already exists, start it using:

```bash
docker start rate-limiter-redis
```

Verify Redis:

```bash
docker exec -it rate-limiter-redis redis-cli ping
```

Expected output:

```text
PONG
```

### 6. Start the Application

Development mode:

```bash
npm run dev
```

Production-style local start:

```bash
npm start
```

The application runs at:

```text
http://localhost:5000
```

Health check:

```text
http://localhost:5000/health
```

---

## 🧪 Running Tests

Run the complete automated test suite:

```bash
npm test
```

The test suite covers:

- Token Bucket behavior.
- Rate-limiting middleware.
- Login brute-force protection.
- Input validation.
- Security headers and malformed JSON handling.

---

## ⚡ Running Load Tests

### Baseline Test

```bash
k6 run load-tests/baseline.js
```

### Burst Test

```bash
k6 run load-tests/burst-test.js
```

To save results locally:

```bash
k6 run --out json=load-tests/results/burst.jsonl load-tests/burst-test.js
```

Load-test result files are kept out of GitHub to avoid committing large generated files.

---

## 📚 Project Documentation

Detailed technical documentation is available in the `documentation/` directory.

| Document | Description |
|---|---|
| `system-design.md` | Architecture, design decisions, and system workflow. |
| `performance-report.md` | Baseline and burst-test analysis. |
| `scaling-architecture.md` | Proposed 10× scalable architecture. |
| `capacity-estimate.md` | Infrastructure and capacity planning. |

---

## 🔮 Future Improvements

- Integrate JWT authentication with protected API routes.
- Deploy multiple application instances.
- Implement Redis Cluster when required.
- Add centralized monitoring and alerting.
- Perform distributed load testing.
- Introduce advanced rate-limit policies.
- Add production deployment automation.

---

## 🎯 Project Objectives Achieved

- [x] Implement Token Bucket algorithm.
- [x] Integrate Redis for distributed rate limiting.
- [x] Implement atomic Lua scripts.
- [x] Apply user, IP, and route-based limits.
- [x] Implement login brute-force protection.
- [x] Add security hardening and input validation.
- [x] Create automated tests.
- [x] Perform baseline load testing.
- [x] Perform burst load testing.
- [x] Prepare performance analysis.
- [x] Design a 10× scaling architecture.
- [x] Prepare a capacity estimate.

---

## 👨‍💻 Author

**Rushabh Patil**

GitHub: [@rushabh-patil-1504](https://github.com/rushabh-patil-1504)

Project Repository:

[Distributed Rate Limiter](https://github.com/rushabh-patil-1504/distributed-rate-limiter)

---

<p align="center">
  <strong>Built with Node.js, Redis, and a focus on secure and scalable API design.</strong>
</p>
