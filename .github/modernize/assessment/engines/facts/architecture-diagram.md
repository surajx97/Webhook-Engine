# Architecture Diagram

The application uses a React dashboard, an authenticated Express API, PostgreSQL for durable state, and Redis with BullMQ for asynchronous webhook delivery.

## Application Architecture

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart TD
    subgraph ClientLayer["Client Layer"]
        Browser["Web browser"]
    end
    subgraph PresentationLayer["Presentation Layer"]
        Dashboard["React dashboard"]
    end
    subgraph ApplicationLayer["Application Layer"]
        Api["Express REST API"]
        Worker["BullMQ delivery worker"]
        Receiver["Mock or customer webhook"]
    end
    subgraph DataLayer["Data Layer"]
        Postgres[("PostgreSQL")]
        Redis[("Redis and BullMQ queue")]
    end

    Browser -->|"user interaction"| Dashboard
    Dashboard -->|"authenticated REST requests"| Api
    Api -->|"persist clients events endpoints and results"| Postgres
    Api -->|"enqueue delivery jobs"| Redis
    Redis -->|"deliver queued jobs"| Worker
    Worker -->|"signed HTTP POST"| Receiver
    Worker -->|"record delivery outcomes"| Postgres
    Dashboard -->|"analytics and delivery history"| Api
```

### Technology Stack Summary

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Presentation | React, Vite, TypeScript | React 19; Vite 8 | Dashboard for clients, endpoints, events, and analytics |
| API | Node.js, Express, TypeScript | Node.js 20; Express 4 | Authenticated REST API and request validation |
| Data access | Prisma ORM | Prisma 5 | Typed access to persisted application records |
| Database | PostgreSQL | 15 | Durable client, webhook, event, attempt, and DLQ state |
| Queue | Redis, BullMQ | Redis 7; BullMQ 5 | Persistent asynchronous jobs and retries |
| Receiver | Express mock server | Express 4 | Local HTTP destination for successful and failed test deliveries |

### Data Storage & External Services

PostgreSQL stores application records and delivery outcomes. Redis is the BullMQ job store; the worker consumes queued work and sends signed HTTP requests to a webhook destination. The mock receiver is a local development service, not a production dependency.

### Key Architectural Decisions

- Event ingestion and webhook delivery are decoupled through BullMQ and Redis.
- The API stores event and pending-delivery records before the worker handles delivery asynchronously.
- Failed jobs use exponential backoff; exhausted jobs are recorded in the dead-letter queue.

## Component Relationships

<!-- mermaid-checked: no \n, no em-dash/en-dash, no {} in labels, subgraphs are id["label"], arrows are -->|"label"|, all subgraphs closed by end, ids unique -->
```mermaid
flowchart LR
    subgraph cPresentation["Presentation"]
        cPages["Dashboard pages"]
        cApiClient["Dashboard API client"]
    end
    subgraph cApiLayer["API Layer"]
        cRoutes["Express routes"]
        cAuth["API key authentication"]
        cControllers["Controllers"]
        cValidators["Zod validators"]
    end
    subgraph cBusiness["Business Logic"]
        cEventService["Event service"]
        cWebhookService["Webhook service"]
        cDeliveryService["Delivery service"]
        cAnalyticsService["Analytics and DLQ services"]
    end
    subgraph cInfrastructure["Infrastructure"]
        cQueue["BullMQ queue"]
        cWorker["Delivery worker"]
        cMock["Mock receiver"]
        cPrisma["Prisma client"]
        cDatabase[("PostgreSQL")]
        cRedis[("Redis")]
    end

    cPages -->|"calls"| cApiClient
    cApiClient -->|"HTTP requests"| cRoutes
    cRoutes -->|"protects routes"| cAuth
    cAuth -->|"authorized request"| cControllers
    cControllers -->|"validates input"| cValidators
    cControllers -->|"delegates"| cEventService
    cControllers -->|"delegates"| cWebhookService
    cControllers -->|"reads analytics and DLQ"| cAnalyticsService
    cEventService -->|"finds active matches"| cWebhookService
    cEventService -->|"creates jobs"| cQueue
    cQueue -->|"stores jobs"| cRedis
    cRedis -->|"provides jobs"| cWorker
    cWorker -->|"sends delivery"| cDeliveryService
    cDeliveryService -->|"signed HTTP POST"| cMock
    cEventService -->|"writes event and pending state"| cPrisma
    cDeliveryService -->|"writes result and failure count"| cPrisma
    cAnalyticsService -->|"queries records"| cPrisma
    cPrisma -->|"database operations"| cDatabase
```

### Component Inventory

| Component | Layer | Type | Responsibility |
|---|---|---|---|
| Dashboard pages | Presentation | React pages | Sign-in, webhook management, event submission, analytics, DLQ |
| Dashboard API client | Presentation | Fetch wrapper | Adds API key and sends REST requests |
| Express routes | API | Routers | Maps HTTP endpoints to controllers |
| API key authentication | API | Middleware | Resolves the request key to a client |
| Controllers | API | Controllers | Translate HTTP requests into service calls and responses |
| Zod validators | API | Validation | Validate client, webhook, and event inputs |
| Event service | Business logic | Service | Persists events and creates delivery jobs |
| Webhook service | Business logic | Service | Manages endpoints and finds active event matches |
| Delivery service | Business logic | Service | Signs requests, sends HTTP, records results, and handles DLQ |
| Analytics and DLQ services | Business logic | Services | Query delivery metrics, history, and failed jobs |
| BullMQ queue | Infrastructure | Queue | Stores asynchronous delivery jobs and retry policy |
| Delivery worker | Infrastructure | Worker | Consumes jobs and processes webhook delivery |
| Mock receiver | Infrastructure | Test server | Provides local success and intentional HTTP 500 routes |
| Prisma client and PostgreSQL | Data | ORM and database | Persist clients, webhooks, events, and outcomes |
| Redis | Infrastructure | Queue store | Persists queued and retrying BullMQ jobs |
