package com.yoursstudio.marketplace.controller;

import com.yoursstudio.marketplace.domain.CancelRequest;
import com.yoursstudio.marketplace.domain.Order;
import com.yoursstudio.marketplace.domain.Payment;
import com.yoursstudio.marketplace.repository.OrderRepository;
import com.yoursstudio.marketplace.repository.PaymentRepository;
import com.yoursstudio.marketplace.service.MmqrPaymentService;
import com.yoursstudio.marketplace.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class OrderAndPaymentController {

    public record WebhookPayload(String transactionRef, long paidAmountMmk, String gatewayTxnId) {}
    public record CancelOrderInput(String reason) {}

    private final OrderService orderService;
    private final OrderRepository orderRepository;
    private final PaymentRepository paymentRepository;
    private final MmqrPaymentService mmqrPaymentService;

    @Value("${app.mmqr.sandbox-enabled:true}")
    private boolean sandboxEnabled;

    @PostMapping("/orders")
    public ResponseEntity<OrderService.CheckoutResult> createOrder(
            Authentication auth,
            @RequestBody OrderService.CheckoutRequest req
    ) {
        UUID customerId = (UUID) auth.getPrincipal();
        return ResponseEntity.ok(orderService.createOrder(customerId, req));
    }

    @GetMapping("/orders/my")
    public List<Order> myOrders(Authentication auth) {
        UUID customerId = (UUID) auth.getPrincipal();
        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(customerId);
    }

    @PostMapping("/orders/{orderId}/cancel-request")
    public ResponseEntity<CancelRequest> cancelOrder(
            Authentication auth,
            @PathVariable UUID orderId,
            @RequestBody CancelOrderInput input
    ) {
        UUID customerId = (UUID) auth.getPrincipal();
        return ResponseEntity.ok(orderService.requestOrderCancellation(customerId, orderId, input.reason()));
    }

    /**
     * Signed server-to-server webhook endpoint for MMQR / KBZPay / WavePay automatic verification.
     */
    @PostMapping("/payments/webhooks/{provider}")
    public ResponseEntity<Payment> handlePaymentWebhook(
            @PathVariable String provider,
            @RequestHeader("X-MMQR-Signature") String signature,
            @RequestBody WebhookPayload payload
    ) {
        Payment verified = mmqrPaymentService.verifyWebhookCallback(
                payload.transactionRef(),
                payload.paidAmountMmk(),
                payload.gatewayTxnId(),
                signature
        );
        return ResponseEntity.ok(verified);
    }

    /**
     * Sandbox Simulator endpoint for instant 1-click end-to-end Dynamic MMQR verification during development.
     */
    @PostMapping("/payments/{transactionRef}/sandbox-verify")
    public ResponseEntity<?> simulateSandboxVerification(@PathVariable String transactionRef) {
        if (!sandboxEnabled) {
            return ResponseEntity.status(403).body(Map.of("error", "Sandbox verification disabled in production"));
        }
        Payment payment = paymentRepository.findByTransactionRef(transactionRef).orElseThrow();
        String mockGatewayTxn = "MMQR-SANDBOX-" + System.currentTimeMillis();
        String sig = mmqrPaymentService.computeHmacSha256(
                transactionRef + ":" + payment.getAmountMmk() + ":" + mockGatewayTxn
        );
        return ResponseEntity.ok(mmqrPaymentService.verifyWebhookCallback(
                transactionRef, payment.getAmountMmk(), mockGatewayTxn, sig
        ));
    }
}
