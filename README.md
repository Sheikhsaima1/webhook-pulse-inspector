# Webhook Pulse Inspector

Zero-dependency Node.js HTTP webhook debugger, **HMAC-SHA256 signature verifier**, and **real-time SSE payload inspector**.

## Features
- **Live Webhook Ingest (`POST /ingest`):** Captures HTTP method, headers, body, and timestamp in memory.
- **HMAC-SHA256 Signature Check:** Signs and verifies `X-Pulse-Signature` using `crypto.timingSafeEqual`.
- **Real-Time Browser UI (`/`):** Streams captured payloads instantly via Server-Sent Events (`/api/stream`) with 1-click test event sender.

## Quick Start
```bash
npm test
npm start
```
Open `http://localhost:4321` in your browser.
