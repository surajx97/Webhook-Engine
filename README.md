<div align="center">

<!-- Animated Hero Banner (Capsule Render) -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,50:312e81,100:6366f1&height=200&section=header&text=Webhook%20Engine&fontSize=58&fontColor=ffffff&fontAlignY=38&desc=Distributed%20Webhook%20Delivery%20Infrastructure&descAlignY=62&descSize=18&animation=fadeIn" width="100%" alt="Webhook Engine Header"/>

<!-- Animated Typing SVG -->
<a href="https://git.io/typing-svg">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=20&duration=2800&pause=1000&color=818CF8&center=true&vCenter=true&width=680&lines=Replicating+Stripe+%2F+GitHub+%2F+Razorpay+infrastructure;Async+Fan-out+with+BullMQ+%2B+Redis+%2B+PostgreSQL;HMAC-SHA256+Signing+%2B+Exponential+Backoff+Retries;Circuit+Breaker+%2B+Dead+Letter+Queue+Built-in" alt="Typing SVG" />
</a>

<br/>

<!-- Dynamic GitHub & Status Badges -->
![GitHub Stars](https://img.shields.io/github/stars/YOUR_USERNAME/YOUR_REPOSITORY?style=for-the-badge&logo=github&color=6366f1&labelColor=0f172a)
![GitHub Forks](https://img.shields.io/github/forks/YOUR_USERNAME/YOUR_REPOSITORY?style=for-the-badge&logo=github&color=22c55e&labelColor=0f172a)
![License](https://img.shields.io/badge/License-MIT-38bdf8?style=for-the-badge&labelColor=0f172a)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-f59e0b?style=for-the-badge&labelColor=0f172a)

<br/>

<!-- Quick Navigation -->
**[Overview](#-what-is-this)** •
**[Live Diagrams](#-live-architecture--flow-diagrams)** •
**[Features](#-features)** •
**[Quick Start](#-quick-start)** •
**[API Reference](#-api-reference)** •
**[Deploy](#-deployment)**

<br/>

<!-- Skill Icons Strip -->
<img src="https://skillicons.dev/icons?i=ts,nodejs,express,postgres,prisma,redis,react,vite,tailwind,docker,nginx,aws&theme=dark" alt="Tech Stack Icons" />

</div>

---

## 📌 What Is This?

When a payment succeeds on Stripe, dozens of services need to know — your email system, analytics platform, and accounting software. Stripe notifies them all via **webhooks**: signed HTTP `POST` requests sent to registered URLs.

**Webhook Engine** is the **distributed infrastructure that powers that system** — built from scratch with async job queues, exponential backoff retries, circuit breakers, idempotency, and a Dead Letter Queue (DLQ).

> **Key Guarantee:** The `POST /api/v1/events` response confirms the event was persisted and queued; actual HTTP delivery runs asynchronously in dedicated BullMQ workers so slow receivers never block ingestion.

---

## 🗺️ Live Architecture & Flow Diagrams

> All diagrams below use **Mermaid.js** and render natively as interactive SVGs on GitHub.

### 1. System Architecture (End-to-End Fan-out)

```mermaid
flowchart LR
    subgraph Client["🖥️ Client & UI"]
        UI["React 19 Dashboard<br/>(localhost:5173)"]
        EXT["External App / cURL"]
    end

    subgraph Edge["🛡️ Edge Layer"]
        NGINX["Nginx Reverse Proxy<br/>(Rate Limit + Headers)"]
    end

    subgraph Core["⚙️ Backend Core"]
        API["Express API<br/>(localhost:3000)"]
        DB[("PostgreSQL 15<br/>Prisma ORM")]
        REDIS[("Redis 7<br/>BullMQ Queue")]
        WORKER["BullMQ Delivery Worker<br/>(10 concurrent jobs)"]
    end

    subgraph Targets["🌐 Subscriber Endpoints"]
        SUBA["Subscriber A<br/>(200 OK - 45ms)"]
        SUBB["Subscriber B<br/>(500 → Retry → 200 OK)"]
        SUBC["Subscriber C<br/>(Dead → DLQ)"]
        MOCK["Mock Receiver<br/>(localhost:4000)"]
    end

    UI & EXT --> NGINX --> API
    API -->|1. Persist event| DB
    API -->|2. Enqueue fan-out jobs| REDIS
    REDIS -->|3. Pull job| WORKER
    WORKER -->|4. Sign HMAC-SHA256 & POST| SUBA & SUBB & SUBC & MOCK
    WORKER -->|5. Update outcome & metrics| DB
    WORKER -.->|Exhausted retries| DB
```

### 2. Event Lifecycle (Sequence Diagram)

```mermaid
sequenceDiagram
    autonumber
    actor App as Your App / Dashboard
    participant API as Express API
    participant DB as PostgreSQL
    participant Q as Redis (BullMQ)
    participant W as Delivery Worker
    participant Sub as Subscriber Endpoint

    App->>API: POST /api/v1/events (x-api-key + idempotencyKey)
    API->>DB: Save Event + Find Matching Webhooks
    API->>Q: Enqueue Delivery Jobs (Fan-out)
    API-->>App: 202 Accepted (Event Queued)

    loop Async Delivery (up to 5 attempts)
        Q->>W: Dispatch Job
        W->>Sub: POST payload + x-webhook-signature (HMAC-SHA256)
        alt HTTP 2xx Response
            Sub-->>W: 200 OK
            W->>DB: Log SUCCESS + response_time_ms
        else HTTP 4xx/5xx or Timeout
            Sub-->>W: 500 Error
            W->>DB: Increment failure_count + Log FAILED
            W->>Q: Schedule Retry (1s → 2s → 4s → 8s → 16s)
        end
    end

    opt All 5 Attempts Exhausted
        W->>DB: Move Delivery to Dead Letter Queue (DLQ)
    end
```

### 3. Retry, Exponential Backoff & Circuit Breaker State Machine

```mermaid
stateDiagram-v2
    [*] --> Attempt1: Event Fired
    Attempt1 --> Delivered: 2xx OK
    Attempt1 --> Wait1s: Fail (500 / Timeout)

    Wait1s --> Attempt2: Backoff 1s
    Attempt2 --> Delivered: 2xx OK
    Attempt2 --> Wait2s: Fail

    Wait2s --> Attempt3: Backoff 2s
    Attempt3 --> Delivered: 2xx OK
    Attempt3 --> Wait4s: Fail

    Wait4s --> Attempt4: Backoff 4s
    Attempt4 --> Delivered: 2xx OK
    Attempt4 --> Wait8s: Fail

    Wait8s --> Attempt5: Backoff 8s (Final)
    Attempt5 --> Delivered: 2xx OK
    Attempt5 --> DLQ: Fail (Exhausted)

    state CircuitBreaker {
        [*] --> Active
        Active --> Suspended: 10 Consecutive Failures
        Suspended --> Active: Manual Reactivate API/UI
    }

    DLQ --> ManualRetry: Retry from API / Dashboard
    ManualRetry --> Attempt1
    Delivered --> [*]
```

### 4. Database Schema (Entity-Relationship Diagram)

```mermaid
erDiagram
    CLIENTS ||--o{ WEBHOOKS : owns
    CLIENTS ||--o{ EVENTS : fires
    EVENTS ||--o{ DELIVERY_ATTEMPTS : triggers
    WEBHOOKS ||--o{ DELIVERY_ATTEMPTS : receives
    EVENTS ||--o{ DEAD_LETTER_QUEUE : exhausts
    WEBHOOKS ||--o{ DEAD_LETTER_QUEUE : fails

    CLIENTS {
        uuid id PK
        string name
        string api_key UK
        timestamp created_at
    }
    WEBHOOKS {
        uuid id PK
        uuid client_id FK
        string url
        string secret
        string[] event_types
        enum status "ACTIVE | SUSPENDED | INACTIVE"
        int failure_count
        timestamp created_at
        timestamp updated_at
    }
    EVENTS {
        uuid id PK
        uuid client_id FK
        string event_type
        jsonb payload
        string idempotency_key UK
        timestamp created_at
    }
    DELIVERY_ATTEMPTS {
        uuid id PK
        uuid event_id FK
        uuid webhook_id FK
        enum status "SUCCESS | FAILED | PENDING | DLQ"
        int http_status_code
        int response_time_ms
        int attempt_number
        timestamp next_retry_at
        string error_message
        timestamp created_at
    }
    DEAD_LETTER_QUEUE {
        uuid id PK
        uuid event_id FK
        uuid webhook_id FK
        string last_error
        int total_attempts
        timestamp moved_at
    }
```

---

## ✨ Features

| Category | Feature | Description |
| :--- | :--- | :--- |
| **Core Delivery** | **Event Fan-out** | One event delivered to ALL matching webhook subscribers |
| | **Async Queue** | BullMQ + Redis for durable, crash-safe job processing |
| | **Wildcard Events** | Subscribe to `*` to receive all event types |
| **Reliability** | **Exponential Backoff** | `1s → 2s → 4s → 8s → 16s` retry delays across 5 attempts |
| | **Circuit Breaker** | Auto-suspends endpoints after 10 consecutive failures |
| | **Dead Letter Queue** | Preserves exhausted deliveries with manual retry via API/UI |
| | **Idempotency Keys** | Prevents duplicate event processing on client retries |
| **Security** | **HMAC-SHA256 Signing** | Per-webhook secret signature on every delivery (Stripe-style) |
| | **API Key Auth** | Protected routes require `x-api-key` header |
| | **3-Layer Rate Limiting** | Global, per API key, and per IP protection |
| | **Hardened Container** | Helmet.js headers + non-root Docker production user |
| **Observability** | **Real-time Analytics** | Success rate, avg/min/max latency, and DLQ counts |
| | **Delivery History** | Every attempt logged with HTTP status and response time |
| | **Structured Logging** | Winston colorized dev logs and JSON production logs |

---

## 🧩 Components & Ports

| Part | Port | Responsibility |
| :--- | :---: | :--- |
| **React Dashboard** | `5173` | Sign in, register endpoints, fire events, inspect analytics/history |
| **Express API** | `3000` | Auth, validation (Zod), event persistence, BullMQ job enqueueing |
| **PostgreSQL 15** | `5434` | Clients, webhook configs, events, delivery state, DLQ records |
| **Redis 7** | `6380` | BullMQ job queue and retry scheduling |
| **Delivery Worker** | — | Processes up to 10 concurrent jobs, signs & sends HTTP POST |
| **Mock Receiver** | `4000` | Local test sink (`/webhook` for 200 OK, `/webhook-fail` for 500) |

---

## 🚀 Quick Start

### Prerequisites
* **Node.js** 20+
* **Docker Desktop**

### 1. Clone & install
```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
cd webhook-delivery-engine
npm install
```

### 2. Start PostgreSQL & Redis
```bash
docker-compose up postgres redis -d
```

### 3. Configure environment
```bash
cp .env.example .env
```

```env
PORT=3000
NODE_ENV=development
DATABASE_URL="postgresql://webhookuser:webhookpass@localhost:5434/webhookdb"
REDIS_URL="redis://localhost:6380"
JWT_SECRET="your-secret-here"
API_KEY_PREFIX="whe"
```

### 4. Push database schema
```bash
npx prisma generate
npx prisma db push
```

### 5. Run all services
```bash
# Terminal 1 — API Server
npm run dev

# Terminal 2 — Delivery Worker
npm run dev:worker

# Terminal 3 — Mock Webhook Receiver
npm run dev:mock

# Terminal 4 — React Dashboard
cd dashboard && npm install && npm run dev
```

Open **`http://localhost:5173`** → Register a client → Copy your API key → Start firing events!

---

## 🧪 Local Testing Walkthrough (Success & Failure)

<details>
<summary><b>Click to expand PowerShell Success & Failure Testing Guide</b></summary>
<br/>

#### 1. Verify health & set API key
```powershell
Invoke-RestMethod http://localhost:3000/api/v1/health
Invoke-RestMethod http://localhost:4000/webhooks

$API_URL = "http://localhost:3000/api/v1"
$API_KEY = "whe_replace_with_your_own_key"
$headers = @{ "x-api-key" = $API_KEY }
```

#### 2. Register & test a succeeding webhook (`200 OK`)
```powershell
$body = @{
  url = "http://localhost:4000/webhook"
  eventTypes = @("payment.success")
} | ConvertTo-Json -Depth 5

Invoke-RestMethod -Uri "$API_URL/webhooks" -Method Post -Headers $headers -ContentType "application/json" -Body $body
```
Fire a `payment.success` event from the dashboard and inspect `Invoke-RestMethod http://localhost:4000/webhooks`.

#### 3. Intentionally fail one delivery (`500` → Backoff → DLQ)
```powershell
$failBody = @{
  url = "http://localhost:4000/webhook-fail"
  eventTypes = @("payment.failed")
} | ConvertTo-Json -Depth 5

$failedWebhook = Invoke-RestMethod -Uri "$API_URL/webhooks" -Method Post -Headers $headers -ContentType "application/json" -Body $failBody
$webhookId = $failedWebhook.data.id

$evtBody = @{
  eventType = "payment.failed"
  payload = @{ orderId = "failure-test-001"; reason = "local mock failure test" }
} | ConvertTo-Json -Depth 5

$eventResult = Invoke-RestMethod -Uri "$API_URL/events" -Method Post -Headers $headers -ContentType "application/json" -Body $evtBody
$eventId = $eventResult.data.event.id
```
Wait ~30 seconds for the 5 retries (`1s, 2s, 4s, 8s`) to finish, then inspect:
```powershell
Invoke-RestMethod -Uri "$API_URL/events/$eventId/status" -Headers $headers
Invoke-RestMethod -Uri "$API_URL/webhooks/$webhookId/history" -Headers $headers
Invoke-RestMethod -Uri "$API_URL/dlq" -Headers $headers
```

#### 4. Reactivate a suspended webhook (after 10 consecutive failures)
```powershell
Invoke-RestMethod -Uri "$API_URL/webhooks/$webhookId/reactivate" -Method Post -Headers $headers
```

| Symptom | Quick Fix |
| :--- | :--- |
| API key rejected | Confirm `x-api-key` matches the client key saved on registration |
| No matching webhooks | Verify event type, client ownership, and `ACTIVE` status |
| Queued but never arrives | Check that `npm run dev:worker` and Redis are running |
| `/webhooks` stays empty | Mock `GET /webhooks` only records successful `/webhook` calls |
| Response time is `0 ms` | Only successful deliveries contribute to avg latency |

</details>

<details>
<summary><b>Click to expand Local Load Testing Script (50 Events Baseline)</b></summary>
<br/>

Local limits: **100 req / 15m** (global), **60 events / min** (per API key), **10 concurrent jobs**, **30s timeout**.

```powershell
$success = 0; $failed = 0; $totalElapsedMs = 0

for ($i = 1; $i -le 50; $i++) {
  $body = @{
    eventType = "payment.success"
    payload = @{ amount = 1000; currency = "INR"; orderId = "load-$i" }
  } | ConvertTo-Json

  $sw = [Diagnostics.Stopwatch]::StartNew()
  try {
    Invoke-RestMethod -Uri "$API_URL/events" -Method Post -Headers $headers -ContentType "application/json" -Body $body | Out-Null
    $success++
  } catch { $failed++ }
  $sw.Stop()
  $totalElapsedMs += $sw.ElapsedMilliseconds
  Start-Sleep -Milliseconds 100
}

Write-Host "Accepted: $success | Failed: $failed | Avg API Latency: $([math]::Round($totalElapsedMs / ($success + $failed), 2)) ms"
```

</details>

---

## 📡 API Reference

**Base URL:** `http://localhost:3000/api/v1` (dev) | `https://your-api-domain.example/api/v1` (prod)  
**Auth Header:** `x-api-key: whe_your_api_key_here`

| Group | Method | Endpoint | Description |
| :--- | :---: | :--- | :--- |
| **Clients** | `POST` | `/clients/register` | Register a client & receive API key |
| **Webhooks** | `POST` | `/webhooks` | Register a webhook URL + event types |
| | `GET` | `/webhooks` | List all webhooks |
| | `GET` | `/webhooks/:id` | Get single webhook details |
| | `PUT` | `/webhooks/:id` | Update webhook URL or events |
| | `DELETE` | `/webhooks/:id` | Delete webhook |
| | `GET` | `/webhooks/:id/history` | Delivery history & stats |
| | `POST` | `/webhooks/:id/reactivate` | Reactivate a suspended webhook |
| **Events** | `POST` | `/events` | Ingest event (triggers fan-out) |
| | `GET` | `/events/:id/status` | Get delivery status |
| **DLQ** | `GET` | `/dlq` | View all failed deliveries |
| | `POST` | `/dlq/:id/retry` | Manually retry a failed delivery |
| **Analytics** | `GET` | `/analytics/overview` | System-wide metrics |
| | `GET` | `/analytics/webhook/:id` | Per-webhook latency & stats |
| **Health** | `GET` | `/health` | Service health & uptime |

<details>
<summary><b>Click to expand Sample Request / Response Payloads & Supported Events</b></summary>
<br/>

**Supported Event Types:**
`payment.success` · `payment.failed` · `order.created` · `order.updated` · `order.cancelled` · `user.created` · `user.deleted` · `subscription.created` · `subscription.cancelled` · `*` (wildcard)

```json
// POST /events
{
  "eventType": "payment.success",
  "payload": { "amount": 1000, "currency": "INR", "orderId": "ord_123" },
  "idempotencyKey": "optional-unique-key"
}

// Response
{
  "success": true,
  "message": "Event queued for delivery to 2 webhook(s)",
  "data": {
    "event": { "id": "uuid", "eventType": "payment.success" },
    "deliveries": [
      { "deliveryAttemptId": "uuid", "webhookId": "uuid", "status": "PENDING" }
    ]
  }
}
```

</details>

---

## 🔐 Webhook Signature Verification

Every delivery includes verification headers:
```http
x-webhook-signature: sha256=abc123...
x-webhook-timestamp: 1234567890
x-webhook-id:        evt_uuid
x-webhook-attempt:   1
```

```javascript
const crypto = require('crypto');

function verifyWebhook(payload, signature, secret) {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex');

  return signature === `sha256=${expected}`;
}

app.post('/webhook', (req, res) => {
  const sig = req.headers['x-webhook-signature'];
  if (!verifyWebhook(req.body, sig, process.env.WEBHOOK_SECRET)) {
    return res.status(401).json({ error: 'Invalid signature' });
  }
  res.status(200).json({ received: true });
});
```

---

## 🚢 Deployment

### Production Backend (Docker Compose on AWS EC2)
```bash
docker-compose -f docker-compose.prod.yml --env-file .env.production up -d --build
npm run prod:logs   # Tail logs
npm run prod:down   # Stop services
```

| Container | Purpose | Port |
| :--- | :--- | :---: |
| `webhook_nginx` | Reverse proxy + security headers | `80` (public) |
| `webhook_app` | Express API server | `3000` (internal) |
| `webhook_worker` | BullMQ delivery worker | — |
| `webhook_postgres_prod` | PostgreSQL 15 database | `5432` (internal) |
| `webhook_redis_prod` | Redis 7 queue | `6379` (internal) |

### Frontend Dashboard (Manual Build)
```bash
cd dashboard
cp .env.example .env.local
# Set VITE_API_BASE_URL=https://api.example.com/api/v1
npm install
npm run build
```

---

## 📁 Project Structure

<details>
<summary><b>Click to expand folder tree</b></summary>
<br/>

```text
webhook-delivery-engine/
├── src/
│   ├── config/          # Environment config + constants
│   ├── controllers/     # Thin HTTP request handlers
│   ├── services/        # Business logic (fan-out, delivery, DLQ, analytics)
│   ├── lib/             # Prisma, Redis, BullMQ queue, Winston logger
│   ├── middleware/      # Auth, error handler, rate limiter, idempotency
│   ├── validators/      # Zod schemas
│   ├── routes/          # Express route definitions
│   ├── workers/         # BullMQ delivery worker & boot script
│   ├── mock-server/     # Local test webhook receiver
│   └── server.ts        # App entry point
├── dashboard/           # React 19 + Vite + Tailwind frontend
├── prisma/              # schema.prisma
├── nginx/               # nginx.conf reverse proxy
├── Dockerfile           # Multi-stage production build
├── docker-compose.yml
└── docker-compose.prod.yml
```

</details>

---

## 🧠 Key Engineering Decisions

| Decision | Why It Matters |
| :--- | :--- |
| **BullMQ over async functions** | Async functions die on crash. BullMQ persists jobs in Redis so deliveries survive restarts. |
| **Exponential backoff** | Linear retries hammer struggling servers. Backoff gives downstream services breathing room to recover. |
| **Circuit breaker** | Stops dead endpoints from exhausting worker concurrency and starving healthy webhooks. |
| **Idempotency keys** | Network failures trigger client retries. Idempotency guarantees events aren't processed twice. |
| **Dead Letter Queue (DLQ)** | Failed events are preserved for debugging and manual replay rather than silently dropped. |

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for more information.

<!-- Animated Wave Footer (Capsule Render) -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:6366f1,50:312e81,100:0f172a&height=110&section=footer" width="100%" alt="Footer Wave"/>