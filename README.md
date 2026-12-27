# Yours Studio — Unified Multivendor Fashion Marketplace

Full-stack e-commerce platform built for Myanmar (**MMK** currency, bilingual **Myanmar `မြန်မာ` + English `EN`**) featuring **EMVCo MMQR Dynamic QR + Automatic Webhook Payment Verification**, **KBZPay / WavePay / Cash on Delivery (5,000 / 10,000 MMK deposit rule)**, **Google OAuth 2.0 + Telegram OIDC Login**, **AI Recommendations & Fashion Stylist Assistant**, **Real-time WebSocket + Web Push + Email Notifications**, and **Super Admin / Normal Admin / Seller / Customer** portals.

## Architecture Overview

- **`frontend/`**: React + TypeScript + Tailwind CSS + Vite + PWA (`manifest.webmanifest` & `sw.js` Web Push Service Worker)
- **`backend/`**: Java 21 + Spring Boot 3.3 + Spring Security (JWT + Google OAuth 2.0 + Telegram OIDC) + Spring Data JPA + Flyway + PostgreSQL 16 + WebSocket/STOMP + Spring Mail + Web Push (VAPID)
- **`docker-compose.yml`**: One-command orchestration for PostgreSQL 16, Spring Boot API, and Frontend PWA
- **`docs/ARCHITECTURE.md`**: Complete database schema, security architecture, MMQR payload specification, and API reference

## Quick Start

### 1. Run the Interactive Frontend PWA Immediately (Node.js)

The frontend communicates with the Spring Boot REST/WebSocket backend when running, and also includes a full stateful **Sandbox Mode** (with working EMVCo MMQR Dynamic QR generation, 120s countdown, 1-click Webhook payment verification simulator, Google/Telegram OAuth simulation, AI Shopping Assistant, and live Customer/Seller/Admin/Super Admin dashboards) so you can test every workflow immediately:

```powershell
cd frontend
npm install
npm run dev
```

### 2. Run Full Stack with Docker Compose (PostgreSQL + Spring Boot + Frontend)

```powershell
docker compose up --build
```

- **Storefront & Admin/Seller Portals**: http://localhost:5173
- **Spring Boot REST API & WebSocket**: http://localhost:8080/api/v1
- **PostgreSQL 16**: `localhost:5432` (`yours_studio`)
