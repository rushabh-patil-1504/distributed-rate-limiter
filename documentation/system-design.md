# Distributed Rate Limiter — Legal

**Project:** Distributed API Rate Limiter  
**Stage:** Stage 3 — System Design & Performance  
**Client:** Mid-Size Corporate Law Firm  
**Backend:** Node.js + Express.js  
**Storage:** Redis  
**Algorithm:** Token Bucket  

---

## 1. Project Overview

The Distributed Rate Limiter is a security-focused backend system designed to protect a corporate law firm's public APIs from excessive traffic, API abuse and brute-force login attacks.

The system controls incoming requests based on authenticated users, client IP addresses and API routes.

It uses the Token Bucket algorithm with Redis as centralized storage to maintain consistent rate limits across multiple application instances.

## 2. Problem Statement

The law firm's public APIs may experience excessive requests from automated scripts, malicious clients or legitimate users generating unexpected traffic.

Without rate limiting, these requests can cause:

- Server resource exhaustion.
- Brute-force login attacks.
- API abuse.
- Increased application latency.
- Denial of Service risks.

The proposed system introduces distributed request control and login protection.

## 3. Functional Requirements

1. Implement Token Bucket rate limiting.
2. Support per-user request limits.
3. Support per-IP request limits.
4. Support per-route request limits.
5. Protect login endpoints against brute-force attacks.
6. Configure limits through environment variables.
7. Return HTTP 429 when limits are exceeded.
8. Maintain shared counters using Redis.
9. Support multiple application instances.
10. Provide automated and load-testing capabilities.

## 4. Non-Functional Requirements

- Performance: Minimize rate-limiter overhead.
- Scalability: Design for 10 times expected traffic.
- Reliability: Maintain consistent counters across application instances.
- Security: Protect sensitive authentication endpoints.
- Maintainability: Use modular and configurable code.
- Concurrency: Perform token updates atomically.
- Observability: Record rate-limit decisions and performance metrics.

## 5. Technology Stack

| Component | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express.js |
| Language | JavaScript |
| Rate Limiting | Token Bucket |
| Shared Storage | Redis |
| Atomic Operations | Redis Lua Script |
| Authentication | JWT |
| Password Hashing | bcrypt |
| Automated Testing | Jest + Supertest |
| Load Testing | k6 |
| Version Control | Git + GitHub |

## 6. System Architecture

The system follows a distributed architecture.

### Request Flow

1. A client sends an API request.
2. Express receives the request.
3. Authentication middleware identifies the user when authentication is required.
4. The rate limiter identifies the user, IP address and API route.
5. Redis executes an atomic Token Bucket operation.
6. The system checks all applicable rate limits.
7. Allowed requests continue to the requested API.
8. Rejected requests receive HTTP 429.

### Architecture Diagram

```mermaid
flowchart TD
    A[Client Request] --> B[Load Balancer]
    B --> C[Express API Server]
    C --> D[Authentication Middleware]
    D --> E[Rate Limiter Middleware]

    E --> F[User Limit]
    E --> G[IP Limit]
    E --> H[Route Limit]

    F --> I[Redis]
    G --> I
    H --> I

    I --> J[Atomic Lua Script]
    J --> K{All Limits Passed?}

    K -->|Yes| L[API Controller]
    K -->|No| M[HTTP 429 Response]

    L --> N[Client Response]
    M --> N
```

## 7. Rate Limiting Algorithm

The system uses the Token Bucket algorithm.

Each bucket contains:

- Capacity: Maximum number of tokens.
- Current tokens: Available request allowance.
- Refill rate: Number of tokens generated per second.
- Last refill time: Timestamp of the previous calculation.

### Algorithm

1. Retrieve the bucket state from Redis.
2. Calculate elapsed time.
3. Refill tokens according to the configured rate.
4. Ensure tokens do not exceed bucket capacity.
5. If at least one token exists, consume one token.
6. Otherwise, reject the request.
7. Save the updated state.

### Example

Capacity: 10 tokens.

Refill rate: 2 tokens per second.

A client can initially send 10 requests.

After consuming all tokens, the client must wait for tokens to refill before sending additional requests.

The algorithm will execute atomically using Redis Lua scripting.

## 8. Distributed Rate Limiting

Redis acts as centralized storage for rate-limit information.

Multiple Node.js instances communicate with the same Redis service.

This ensures that request counters are shared instead of being maintained independently by individual servers.

Redis keys will be separated by:

- User identity.
- Client IP.
- API route.

Temporary keys will use expiration to prevent unnecessary storage growth.

## 9. Login Brute-Force Protection

Login endpoints require additional security.

The system will implement:

- IP-based login restrictions.
- Account-based failed-attempt tracking.
- Configurable failed-attempt thresholds.
- Temporary restrictions.
- Progressive delays after repeated failures.
- Generic authentication error messages.

The initial policy will allow five failed attempts within fifteen minutes per account/IP security key.

Successful authentication will reset the corresponding failed-attempt tracking according to the configured security policy.

Permanent account lockouts will be avoided to reduce denial-of-service risks against legitimate users.

## 10. Environment Configuration

Rate limits will be configurable through environment variables.

Initial configuration:

```env
DEFAULT_CAPACITY=100
DEFAULT_REFILL_RATE=10

USER_CAPACITY=60
USER_REFILL_RATE=1

IP_CAPACITY=100
IP_REFILL_RATE=2

LOGIN_MAX_ATTEMPTS=5
LOGIN_WINDOW_SECONDS=900
```

These values are initial development defaults and will be adjusted based on performance testing.

## 11. Error Handling

When a request exceeds its configured limit, the system returns:

HTTP Status: 429 Too Many Requests.

Example:

```json
{
  "success": false,
  "message": "Too many requests. Please try again later.",
  "statusCode": 429
}
```

The response will also include appropriate rate-limit headers and a Retry-After value when applicable.

## 12. Security Considerations

- Validate incoming requests.
- Use JWT authentication for protected endpoints.
- Hash passwords using bcrypt.
- Hash account identifiers before using them in Redis keys.
- Use atomic Redis operations.
- Configure trusted proxy settings carefully before relying on forwarded IP addresses.
- Never expose secrets in API responses.
- Protect Redis from unauthorized network access.
- Avoid permanent account lockouts.
- Apply multiple independent login security controls.

## 13. Trade-Off Analysis

### Token Bucket vs Sliding Window

Token Bucket was selected because it supports controlled bursts, requires relatively little storage and is efficient for general API traffic.

Sliding Window provides more precise time-based request control but may require more storage or additional operations depending on its implementation.

### Redis vs MySQL

Redis was selected because rate limiting requires frequent, low-latency counter operations.

Using MySQL for every request could introduce unnecessary database overhead.

### Centralized vs In-Memory Counters

Centralized Redis storage was selected because multiple application instances must share the same limits.

In-memory counters are simpler but do not provide consistent distributed rate limiting.

### Lua Script vs Separate Redis Commands

Redis Lua scripting was selected because it performs token calculations and updates atomically.

Separate commands could introduce race conditions when multiple requests arrive simultaneously.

## 14. Performance and Scalability

The system will be designed for ten times the expected traffic.

The architecture will support:

- Multiple Node.js instances.
- Shared Redis storage.
- Atomic rate-limit operations.
- Efficient Redis key expiration.
- Configurable request limits.
- Load testing using k6.

Actual throughput and latency will be measured during performance testing.

## 15. Testing Strategy

The following tests will be performed:

1. Token Bucket unit tests.
2. Per-user rate-limit tests.
3. Per-IP rate-limit tests.
4. Per-route rate-limit tests.
5. Login brute-force protection tests.
6. Concurrent request tests.
7. Burst load tests.
8. Baseline performance tests.
9. Protected-system performance tests.

Performance metrics will include:

- Total requests.
- Accepted requests.
- Rejected requests.
- Requests per second.
- Average response time.
- p95 latency.
- CPU utilization.
- Memory utilization.

## 16. Expected Outcome

The completed system will provide centralized, configurable and distributed API rate limiting.

It will protect public APIs from excessive requests, provide additional login security and demonstrate its performance through automated testing and load-test results.