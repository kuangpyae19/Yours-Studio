-- ============================================================================
-- Yours Studio — Unified Multivendor Fashion Marketplace (Myanmar / MMK)
-- Flyway Migration V1: Core Schema, Auth (Google + Telegram OIDC), MMQR, RBAC
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users & External OAuth/OIDC Identities
CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email               VARCHAR(255) UNIQUE,
    username            VARCHAR(100) UNIQUE,
    password_hash       VARCHAR(255),
    full_name           VARCHAR(200) NOT NULL,
    phone               VARCHAR(40),
    avatar_url          TEXT,
    role                VARCHAR(30) NOT NULL CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'CUSTOMER')),
    preferred_lang      VARCHAR(10) NOT NULL DEFAULT 'my' CHECK (preferred_lang IN ('my', 'en')),
    needs_email_binding BOOLEAN NOT NULL DEFAULT FALSE,
    active              BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_identities (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    provider            VARCHAR(30) NOT NULL CHECK (provider IN ('GOOGLE', 'TELEGRAM')),
    provider_sub        VARCHAR(255) NOT NULL,
    provider_username   VARCHAR(150),
    provider_email      VARCHAR(255),
    linked_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (provider, provider_sub)
);

-- 2. Sellers (Multivendor Brands)
CREATE TABLE sellers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id       UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    store_name          VARCHAR(200) NOT NULL,
    slug                VARCHAR(200) NOT NULL UNIQUE,
    description_en      TEXT,
    description_my      TEXT,
    logo_url            TEXT,
    township            VARCHAR(120) NOT NULL DEFAULT 'Kamayut, Yangon',
    commission_rate     NUMERIC(5,2) NOT NULL DEFAULT 10.00,
    verified            BOOLEAN NOT NULL DEFAULT FALSE,
    active              BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Customer Delivery Addresses
CREATE TABLE customer_addresses (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label               VARCHAR(60) NOT NULL DEFAULT 'Home',
    recipient_name      VARCHAR(200) NOT NULL,
    phone               VARCHAR(40) NOT NULL,
    region              VARCHAR(100) NOT NULL,
    township            VARCHAR(120) NOT NULL,
    street_address      TEXT NOT NULL,
    is_default          BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Categories, Products, Images & Size/Color Variants
CREATE TABLE categories (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                VARCHAR(120) NOT NULL UNIQUE,
    name_en             VARCHAR(150) NOT NULL,
    name_my             VARCHAR(150) NOT NULL,
    parent_id           UUID REFERENCES categories(id) ON DELETE SET NULL,
    sort_order          INT NOT NULL DEFAULT 0,
    active              BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE products (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id           UUID NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
    category_id         UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    slug                VARCHAR(220) NOT NULL UNIQUE,
    name_en             VARCHAR(255) NOT NULL,
    name_my             VARCHAR(255) NOT NULL,
    description_en      TEXT NOT NULL,
    description_my      TEXT NOT NULL,
    brand               VARCHAR(150) NOT NULL,
    fabric_specs        JSONB NOT NULL DEFAULT '{}'::jsonb,
    size_guide          JSONB NOT NULL DEFAULT '[]'::jsonb,
    shipping_guarantee  VARCHAR(255) NOT NULL DEFAULT 'Yangon 1-2 Days | Mandalay & Nationwide 2-4 Days',
    base_price_mmk      BIGINT NOT NULL CHECK (base_price_mmk >= 0),
    sale_price_mmk      BIGINT CHECK (sale_price_mmk IS NULL OR sale_price_mmk >= 0),
    featured            BOOLEAN NOT NULL DEFAULT FALSE,
    best_seller         BOOLEAN NOT NULL DEFAULT FALSE,
    new_arrival         BOOLEAN NOT NULL DEFAULT FALSE,
    rating_avg          NUMERIC(3,2) NOT NULL DEFAULT 0.00,
    review_count        INT NOT NULL DEFAULT 0,
    sold_count          INT NOT NULL DEFAULT 0,
    active              BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE product_images (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id          UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image_url           TEXT NOT NULL,
    alt_text            VARCHAR(255),
    sort_order          INT NOT NULL DEFAULT 0
);

CREATE TABLE product_variants (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id          UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku                 VARCHAR(100) NOT NULL UNIQUE,
    size                VARCHAR(30) NOT NULL,
    color_name          VARCHAR(60) NOT NULL,
    color_hex           VARCHAR(12) NOT NULL DEFAULT '#111827',
    stock_qty           INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
    low_stock_threshold INT NOT NULL DEFAULT 5,
    UNIQUE (product_id, size, color_name)
);

-- 5. Promotional Coupons
CREATE TABLE coupons (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code                VARCHAR(50) NOT NULL UNIQUE,
    description_en      VARCHAR(255) NOT NULL,
    description_my      VARCHAR(255) NOT NULL,
    discount_type       VARCHAR(20) NOT NULL CHECK (discount_type IN ('PERCENTAGE', 'FIXED_MMK')),
    discount_value      BIGINT NOT NULL CHECK (discount_value > 0),
    min_order_mmk       BIGINT NOT NULL DEFAULT 0,
    max_discount_mmk    BIGINT,
    usage_limit         INT,
    used_count          INT NOT NULL DEFAULT 0,
    expires_at          TIMESTAMPTZ NOT NULL,
    active              BOOLEAN NOT NULL DEFAULT TRUE
);

-- 6. Orders, Order Items, Payments (MMQR / Wallet / COD Deposit) & Cancel Requests
CREATE TABLE orders (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number            VARCHAR(40) NOT NULL UNIQUE,
    customer_id             UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status                  VARCHAR(40) NOT NULL CHECK (status IN (
                                'AWAITING_PAYMENT', 'PAYMENT_VERIFIED', 'PROCESSING',
                                'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED',
                                'CANCEL_REQUESTED', 'CANCELLED', 'REFUNDED'
                            )),
    payment_method          VARCHAR(30) NOT NULL CHECK (payment_method IN ('MMQR', 'KBZ_PAY', 'WAVE_PAY', 'COD')),
    coupon_code             VARCHAR(50),
    subtotal_mmk            BIGINT NOT NULL,
    discount_mmk            BIGINT NOT NULL DEFAULT 0,
    shipping_fee_mmk        BIGINT NOT NULL DEFAULT 0,
    grand_total_mmk         BIGINT NOT NULL,
    deposit_required_mmk    BIGINT NOT NULL DEFAULT 0,
    paid_amount_mmk         BIGINT NOT NULL DEFAULT 0,
    cod_remaining_mmk       BIGINT NOT NULL DEFAULT 0,
    shipping_recipient      VARCHAR(200) NOT NULL,
    shipping_phone          VARCHAR(40) NOT NULL,
    shipping_region         VARCHAR(100) NOT NULL,
    shipping_township       VARCHAR(120) NOT NULL,
    shipping_street         TEXT NOT NULL,
    tracking_number         VARCHAR(80),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id            UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id          UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    variant_id          UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    seller_id           UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT,
    product_name_en     VARCHAR(255) NOT NULL,
    product_name_my     VARCHAR(255) NOT NULL,
    size                VARCHAR(30) NOT NULL,
    color_name          VARCHAR(60) NOT NULL,
    unit_price_mmk      BIGINT NOT NULL,
    quantity            INT NOT NULL CHECK (quantity > 0),
    line_total_mmk      BIGINT NOT NULL
);

CREATE TABLE order_status_history (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id            UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status              VARCHAR(40) NOT NULL,
    note                VARCHAR(255),
    changed_by          UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id            UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    transaction_ref     VARCHAR(80) NOT NULL UNIQUE,
    provider            VARCHAR(30) NOT NULL CHECK (provider IN ('MMQR', 'KBZ_PAY', 'WAVE_PAY')),
    purpose             VARCHAR(30) NOT NULL CHECK (purpose IN ('FULL_PREPAID', 'COD_DEPOSIT')),
    amount_mmk          BIGINT NOT NULL CHECK (amount_mmk > 0),
    mmqr_payload        TEXT NOT NULL,
    gateway_txn_id      VARCHAR(120),
    status              VARCHAR(30) NOT NULL CHECK (status IN ('PENDING', 'VERIFIED', 'EXPIRED', 'FAILED', 'REFUNDED')),
    expires_at          TIMESTAMPTZ NOT NULL,
    verified_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE cancel_requests (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id            UUID NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
    customer_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reason              TEXT NOT NULL,
    refundable_mmk      BIGINT NOT NULL,
    forfeited_deposit   BIGINT NOT NULL DEFAULT 0,
    status              VARCHAR(30) NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    admin_note          TEXT,
    reviewed_by         UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at         TIMESTAMPTZ
);

-- 7. Verified Customer Reviews & Wishlist + Price Drop Alerts
CREATE TABLE reviews (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id          UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    customer_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    order_id            UUID REFERENCES orders(id) ON DELETE SET NULL,
    rating              INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment             TEXT NOT NULL,
    verified_purchase   BOOLEAN NOT NULL DEFAULT TRUE,
    moderation_status   VARCHAR(20) NOT NULL DEFAULT 'APPROVED' CHECK (moderation_status IN ('PENDING', 'APPROVED', 'HIDDEN')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE wishlist_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id          UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    price_alert_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    saved_price_mmk     BIGINT NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, product_id)
);

-- 8. Role-Based Notification Centers, Preferences & PWA Web Push Subscriptions
CREATE TABLE notifications (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    recipient_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_center       VARCHAR(20) NOT NULL CHECK (target_center IN ('CUSTOMER', 'SELLER', 'ADMIN')),
    category            VARCHAR(40) NOT NULL,
    title_en            VARCHAR(200) NOT NULL,
    title_my            VARCHAR(200) NOT NULL,
    body_en             TEXT NOT NULL,
    body_my             TEXT NOT NULL,
    action_url          VARCHAR(255),
    is_read             BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notification_preferences (
    user_id             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    websocket_enabled   BOOLEAN NOT NULL DEFAULT TRUE,
    email_enabled       BOOLEAN NOT NULL DEFAULT TRUE,
    web_push_enabled    BOOLEAN NOT NULL DEFAULT FALSE,
    order_updates       BOOLEAN NOT NULL DEFAULT TRUE,
    payment_alerts      BOOLEAN NOT NULL DEFAULT TRUE,
    price_drop_alerts   BOOLEAN NOT NULL DEFAULT TRUE,
    promotions          BOOLEAN NOT NULL DEFAULT TRUE,
    low_stock_alerts    BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE push_subscriptions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    endpoint            TEXT NOT NULL UNIQUE,
    p256dh_key          TEXT NOT NULL,
    auth_key            TEXT NOT NULL,
    user_agent          VARCHAR(255),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Immutable Admin Activity Audit Logs
CREATE TABLE admin_activity_logs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id            UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    actor_role          VARCHAR(30) NOT NULL,
    actor_name          VARCHAR(200) NOT NULL,
    action              VARCHAR(100) NOT NULL,
    entity_type         VARCHAR(60) NOT NULL,
    entity_id           VARCHAR(100) NOT NULL,
    details             TEXT NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for High-Traffic Queries
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_seller ON products(seller_id);
CREATE INDEX idx_products_brand ON products(brand);
CREATE INDEX idx_orders_customer ON orders(customer_id, created_at DESC);
CREATE INDEX idx_payments_ref ON payments(transaction_ref);
CREATE INDEX idx_notifications_recipient ON notifications(recipient_id, is_read, created_at DESC);
CREATE INDEX idx_audit_logs_created ON admin_activity_logs(created_at DESC);

-- Seed Default Categories & Promotional Coupons
INSERT INTO categories (slug, name_en, name_my, sort_order) VALUES
    ('traditional-modern', 'Modern Myanmar Traditional', 'ခေတ်မီ မြန်မာဝတ်စုံများ', 1),
    ('womens-fashion', 'Women''s Ready-to-Wear', 'အမျိုးသမီး ဖက်ရှင်', 2),
    ('mens-streetwear', 'Men''s Street & Casual', 'အမျိုးသား ဖက်ရှင်', 3),
    ('bags-accessories', 'Bags & Artisanal Accessories', 'အိတ်နှင့် အသုံးအဆောင်များ', 4),
    ('footwear', 'Footwear & Sandals', 'ဖိနပ်အမျိုးမျိုး', 5);

INSERT INTO coupons (code, description_en, description_my, discount_type, discount_value, min_order_mmk, max_discount_mmk, expires_at) VALUES
    ('MINGALABA10', '10% welcome discount on orders over 50,000 MMK', '၅၀,၀၀၀ ကျပ်အထက် ၁၀% ကြိုဆိုလက်ဆောင် လျှော့ဈေး', 'PERCENTAGE', 10, 50000, 20000, NOW() + INTERVAL '180 days'),
    ('YOURS5000', '5,000 MMK off orders over 65,000 MMK', '၆၅,၀၀၀ ကျပ်အထက် ၅,၀၀၀ ကျပ် တိုက်ရိုက်လျှော့ဈေး', 'FIXED_MMK', 5000, 65000, 5000, NOW() + INTERVAL '180 days');
