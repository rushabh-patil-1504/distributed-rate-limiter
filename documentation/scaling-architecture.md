# 10× Expected Load – Scaling Architecture

## 1. Introduction

The objective of this architecture is to prepare the Distributed Rate Limiter for a tenfold increase in expected API traffic.

The current implementation uses Node.js, Express.js, Redis and the Token Bucket algorithm. To support higher traffic, the proposed architecture introduces horizontal application scaling, centralized rate-limit storage, load balancing and monitoring.

## 2. Current Architecture

The current implementation consists of:

- Node.js and Express API server.
- Redis 7 for centralized token storage.
- Token Bucket algorithm.
- Redis Lua scripts for atomic token operations.
- Express middleware for user, IP and route-based rate limiting.

The current development setup uses a single application instance and a single Redis instance.

## 3. Proposed Scalable Architecture

The proposed architecture includes:

1. Load Balancer:
   Distributes incoming API requests across multiple application instances.

2. Multiple Node.js Instances:
   Run multiple Express application instances to distribute application processing.

3. Centralized Redis Infrastructure:
   Maintains shared rate-limit state so that all application instances enforce consistent limits.

4. Redis High Availability:
   Introduces Redis replication and an appropriate failover strategy to improve availability.

5. Monitoring:
   Tracks API response times, request throughput, Redis latency, connection usage and rate-limit rejection counts.

## 4. Scaling Strategy

### Horizontal Application Scaling

Additional Node.js instances can be deployed as traffic increases. Each instance uses the same Redis infrastructure.

### Redis Scaling

Redis capacity can be increased through resource upgrades, connection management and, when necessary, Redis Cluster.

Redis key distribution must preserve the atomicity requirements of Lua scripts. When multiple keys are involved, Redis Cluster deployments must ensure that keys used by the same atomic script are placed in a compatible hash slot.

### Load Balancing

A load balancer distributes incoming requests across healthy application instances.

### Monitoring

Monitoring should include:

- Requests per second.
- Average and p95 response time.
- HTTP 429 responses.
- HTTP 5xx errors.
- Redis command latency.
- Redis memory utilization.
- Active connections.

## 5. Security and Reliability

- Maintain centralized rate-limit state.
- Use authenticated Redis connections and network restrictions.
- Configure health checks for application instances.
- Use controlled reconnection strategies.
- Apply graceful shutdown.
- Monitor Redis availability and application errors.

## 6. Trade-offs

| Component | Advantage | Trade-off |
|---|---|---|
| Multiple Node.js instances | Higher application capacity | More infrastructure complexity |
| Load balancer | Distributes traffic | Additional infrastructure |
| Redis replication | Better availability | Replication and failover complexity |
| Redis Cluster | Horizontal data scaling | Key placement and operational complexity |
| Centralized rate-limit state | Consistent limits across instances | Redis becomes a critical dependency |

## 7. Conclusion

The proposed architecture provides a path for scaling the Distributed Rate Limiter to support ten times the expected traffic.

Horizontal Node.js scaling, centralized Redis state, load balancing and monitoring can improve scalability and reliability.

Actual production capacity must be established through deployment-specific load testing and infrastructure measurements.
