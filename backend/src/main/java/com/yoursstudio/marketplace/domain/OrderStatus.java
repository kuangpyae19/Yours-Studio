package com.yoursstudio.marketplace.domain;

public enum OrderStatus {
    AWAITING_PAYMENT,
    PAYMENT_VERIFIED,
    PROCESSING,
    SHIPPED,
    OUT_FOR_DELIVERY,
    DELIVERED,
    CANCEL_REQUESTED,
    CANCELLED,
    REFUNDED
}
