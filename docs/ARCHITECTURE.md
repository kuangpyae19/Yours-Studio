# Yours Studio — Technical Architecture & API Reference

## 1. Platform Overview
- **Project Name:** Yours Studio
- **Business Model:** Unified Multivendor Fashion Marketplace
- **Target Market:** Myanmar (`MMK` currency, bilingual `မြန်မာ` primary + `English` secondary)
- **Roles:** `SUPER_ADMIN`, `ADMIN` (Normal Admin), `SELLER`, `CUSTOMER`

## 2. Core Business Rules
1. **Authentication Before Shopping:** Visitors may browse catalog, search, filter, compare products, and chat with the AI Stylist without logging in, but must authenticate via **Google OAuth 2.0** (`sub` identity), **Telegram OIDC** (`oauth.telegram.org`), or **Email** before adding items to cart, saving to wishlist, or checking out.
2. **Telegram Email Collection:** Because Telegram OIDC does not automatically include an email claim, `needsEmailBinding` prompts the customer after login to optionally attach an email for order receipts and recovery.
3. **MMQR Dynamic QR + Automatic Webhook Verification:**
   - Generates an EMVCo Merchant-Presented Dynamic QR (`01` = `12`, Currency `104` MMK, exact locked-in `amount`, unique `transactionRef`, CRC-16/CCITT-FALSE checksum, 120-second validity window).
   - Verified server-side via HMAC-SHA256 signed webhook `POST /api/v1/payments/webhooks/{provider}` with real-time STOMP push to `/user/queue/payments`.
4. **Cash on Delivery (COD) Upfront Deposit & Cancellation Policy:**
   - Orders `< 100,000 MMK` require a **5,000 MMK** upfront digital deposit.
   - Orders `>= 100,000 MMK` require a **10,000 MMK** upfront digital deposit.
   - Self-service full-refund cancellation requests apply to **Prepaid** orders prior to shipment; COD deposits (`5,000` / `10,000 MMK`) are non-refundable once confirmed.

## 3. REST & WebSocket API Endpoints
- `POST /api/v1/auth/google` — Verify Google ID token (`sub`), login or register customer
- `POST /api/v1/auth/telegram` — Verify Telegram OIDC token/code (`oauth.telegram.org`), login or register customer
- `POST /api/v1/auth/login` & `POST /api/v1/auth/register` — Email/Username authentication
- `POST /api/v1/auth/bind-email` — Attach email to Telegram-authenticated customer account
- `GET /api/v1/products` & `GET /api/v1/products/{slug}` — Search, filter, sort, and inspect product variants & reviews
- `POST /api/v1/orders` — Create order, apply coupon, compute township shipping & COD deposit, generate Dynamic MMQR
- `POST /api/v1/payments/webhooks/{provider}` — Signed payment switch callback for automatic verification
- `POST /api/v1/payments/{transactionRef}/sandbox-verify` — Local sandbox simulator triggering signed verification
- `POST /api/v1/orders/{orderId}/cancel-request` — Submit prepaid order cancellation request
- `GET /api/v1/ai/recommendations` & `POST /api/v1/ai/assistant` — AI recommendations & bilingual AI Stylist
- `GET /api/v1/notifications` & `PUT /api/v1/notifications/preferences` & `POST /api/v1/notifications/push-subscribe`
- `GET/POST/PUT /api/v1/seller/**` — Vendor catalog, stock management, order fulfillment
- `GET/POST/PUT/DELETE /api/v1/admin/**` — Marketplace management, payment verification, review moderation, CSV export
- `GET/POST /api/v1/super-admin/**` — Create Normal Admin accounts, approve Sellers, inspect Admin Activity Audit Logs
- `WS /ws` — STOMP over WebSocket (`/user/queue/notifications`, `/user/queue/payments`, `/topic/inventory-alerts`)
