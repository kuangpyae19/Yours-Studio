package com.yoursstudio.marketplace.service;

import com.yoursstudio.marketplace.domain.*;
import com.yoursstudio.marketplace.repository.OrderRepository;
import com.yoursstudio.marketplace.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

/**
 * Generates EMVCo-compliant Myanmar Dynamic MMQR payloads (Tag 01 = 12 Dynamic, Currency 104 MMK)
 * with exact locked transaction amount & CRC-16/CCITT-FALSE checksum, and processes signed webhooks.
 */
@Service
@RequiredArgsConstructor
public class MmqrPaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final NotificationService notificationService;
    private final SimpMessagingTemplate messagingTemplate;

    @Value("${app.mmqr.merchant-id}")
    private String merchantId;

    @Value("${app.mmqr.merchant-name}")
    private String merchantName;

    @Value("${app.mmqr.merchant-city}")
    private String merchantCity;

    @Value("${app.mmqr.qr-ttl-seconds}")
    private long qrTtlSeconds;

    @Value("${app.mmqr.webhook-secret}")
    private String webhookSecret;

    @Value("${app.cod.threshold-mmk}")
    private long codThresholdMmk;

    @Value("${app.cod.low-deposit-mmk}")
    private long codLowDepositMmk;

    @Value("${app.cod.high-deposit-mmk}")
    private long codHighDepositMmk;

    public long calculateCodDeposit(long grandTotalMmk) {
        return grandTotalMmk < codThresholdMmk ? codLowDepositMmk : codHighDepositMmk;
    }

    @Transactional
    public Payment createDynamicQrPayment(Order order, String walletProvider) {
        boolean isCod = order.getPaymentMethod() == PaymentMethod.COD;
        long payableNow = isCod ? order.getDepositRequiredMmk() : order.getGrandTotalMmk();
        String purpose = isCod ? "COD_DEPOSIT" : "FULL_PREPAID";
        String provider = isCod
                ? (walletProvider != null ? walletProvider : "MMQR")
                : order.getPaymentMethod().name();

        String txRef = "YS-" + Instant.now().toEpochMilli() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        String emvPayload = buildEmvCoDynamicMmqrPayload(payableNow, txRef);

        Payment payment = Payment.builder()
                .order(order)
                .transactionRef(txRef)
                .provider(provider)
                .purpose(purpose)
                .amountMmk(payableNow)
                .mmqrPayload(emvPayload)
                .status(PaymentStatus.PENDING)
                .expiresAt(Instant.now().plusSeconds(qrTtlSeconds))
                .build();

        return paymentRepository.save(payment);
    }

    @Transactional
    public Payment verifyWebhookCallback(String transactionRef, long paidAmountMmk, String gatewayTxnId, String signatureHex) {
        String expectedSig = computeHmacSha256(transactionRef + ":" + paidAmountMmk + ":" + gatewayTxnId);
        if (!expectedSig.equalsIgnoreCase(signatureHex)) {
            throw new SecurityException("Invalid MMQR webhook HMAC signature");
        }
        return markPaymentVerified(transactionRef, paidAmountMmk, gatewayTxnId);
    }

    @Transactional
    public Payment markPaymentVerified(String transactionRef, long paidAmountMmk, String gatewayTxnId) {
        Payment payment = paymentRepository.findByTransactionRef(transactionRef)
                .orElseThrow(() -> new IllegalArgumentException("Unknown transactionRef: " + transactionRef));

        // Idempotent handling for duplicate gateway callbacks
        if (payment.getStatus() == PaymentStatus.VERIFIED) {
            return payment;
        }
        if (payment.getAmountMmk() != paidAmountMmk) {
            throw new IllegalStateException("Amount mismatch on dynamic MMQR verification");
        }

        payment.setStatus(PaymentStatus.VERIFIED);
        payment.setGatewayTxnId(gatewayTxnId);
        payment.setVerifiedAt(Instant.now());
        paymentRepository.save(payment);

        Order order = payment.getOrder();
        order.setPaidAmountMmk(paidAmountMmk);
        order.setStatus(OrderStatus.PAYMENT_VERIFIED);
        order.setUpdatedAt(Instant.now());
        orderRepository.save(order);

        // Real-time WebSocket push to checkout UI
        messagingTemplate.convertAndSendToUser(
                order.getCustomer().getId().toString(),
                "/queue/payments",
                Map.of(
                        "transactionRef", transactionRef,
                        "orderNumber", order.getOrderNumber(),
                        "status", "VERIFIED",
                        "paidAmountMmk", paidAmountMmk
                )
        );

        // Notify Customer Center
        notificationService.sendNotification(
                order.getCustomer().getId(),
                "CUSTOMER",
                "PAYMENT",
                "Payment Verified — " + order.getOrderNumber(),
                "ငွေပေးချေမှု အောင်မြင်ပါသည် — " + order.getOrderNumber(),
                "Your payment of " + paidAmountMmk + " MMK has been automatically verified.",
                "သင်ပေးချေသော " + paidAmountMmk + " ကျပ်ကို အလိုအလျောက် အတည်ပြုပြီးပါပြီ။",
                "/account/orders/" + order.getOrderNumber()
        );

        return payment;
    }

    public String computeHmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(raw);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to compute HMAC-SHA256", e);
        }
    }

    public String buildEmvCoDynamicMmqrPayload(long amountMmk, String transactionRef) {
        String merchantAccount = tlv("00", "mm.gov.cbm.mmqr") + tlv("01", merchantId);
        String additionalData = tlv("01", transactionRef);

        String bodyWithoutCrc =
                tlv("00", "01") +                     // Payload Format Indicator
                tlv("01", "12") +                     // 12 = Dynamic QR (single-use exact amount)
                tlv("26", merchantAccount) +          // CBM MMQR Merchant Identifier
                tlv("52", "5691") +                   // MCC: Men's & Women's Clothing Stores
                tlv("53", "104") +                    // ISO 4217: 104 = Myanmar Kyat (MMK)
                tlv("54", String.valueOf(amountMmk)) +// Locked Transaction Amount
                tlv("58", "MM") +                     // Country Code: Myanmar
                tlv("59", truncate(merchantName, 25)) +
                tlv("60", truncate(merchantCity, 15)) +
                tlv("62", additionalData) +
                "6304";

        return bodyWithoutCrc + crc16CcittFalse(bodyWithoutCrc);
    }

    private String tlv(String tag, String value) {
        return String.format("%s%02d%s", tag, value.length(), value);
    }

    private String truncate(String val, int max) {
        return val.length() <= max ? val : val.substring(0, max);
    }

    private String crc16CcittFalse(String input) {
        int crc = 0xFFFF;
        for (byte b : input.getBytes(StandardCharsets.US_ASCII)) {
            crc ^= (b & 0xFF) << 8;
            for (int i = 0; i < 8; i++) {
                crc = ((crc & 0x8000) != 0) ? ((crc << 1) ^ 0x1021) : (crc << 1);
            }
        }
        return String.format("%04X", crc & 0xFFFF);
    }
}
