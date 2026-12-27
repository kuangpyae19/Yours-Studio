package com.yoursstudio.marketplace.controller;

import com.yoursstudio.marketplace.domain.*;
import com.yoursstudio.marketplace.repository.*;
import com.yoursstudio.marketplace.service.AdminAuditService;
import com.yoursstudio.marketplace.service.MmqrPaymentService;
import com.yoursstudio.marketplace.service.ReportExportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    public record OrderStatusUpdate(OrderStatus status, String trackingNumber) {}

    private final OrderRepository orderRepository;
    private final ProductVariantRepository variantRepository;
    private final CouponRepository couponRepository;
    private final CancelRequestRepository cancelRequestRepository;
    private final MmqrPaymentService mmqrPaymentService;
    private final ReportExportService reportExportService;
    private final AdminAuditService auditService;

    @GetMapping("/orders")
    public List<Order> listAllOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc();
    }

    @PutMapping("/orders/{orderId}/status")
    public Order updateOrderStatus(
            Authentication auth,
            @PathVariable UUID orderId,
            @RequestBody OrderStatusUpdate req
    ) {
        UUID actorId = (UUID) auth.getPrincipal();
        Order order = orderRepository.findById(orderId).orElseThrow();
        order.setStatus(req.status());
        if (req.trackingNumber() != null) {
            order.setTrackingNumber(req.trackingNumber());
        }
        order.setUpdatedAt(Instant.now());
        Order saved = orderRepository.save(order);
        auditService.record(actorId, "UPDATE_ORDER_STATUS", "ORDER", order.getOrderNumber(),
                "Updated status to " + req.status());
        return saved;
    }

    @PostMapping("/payments/{transactionRef}/manual-verify")
    public Payment manualVerifyPayment(
            Authentication auth,
            @PathVariable String transactionRef,
            @RequestBody Map<String, Object> body
    ) {
        UUID actorId = (UUID) auth.getPrincipal();
        long amount = ((Number) body.get("amountMmk")).longValue();
        String ref = (String) body.getOrDefault("gatewayTxnId", "MANUAL-ADMIN-VERIFY");
        Payment verified = mmqrPaymentService.markPaymentVerified(transactionRef, amount, ref);
        auditService.record(actorId, "MANUAL_VERIFY_PAYMENT", "PAYMENT", transactionRef,
                "Verified " + amount + " MMK (" + ref + ")");
        return verified;
    }

    @GetMapping("/inventory/low-stock")
    public List<ProductVariant> lowStockAlerts() {
        return variantRepository.findLowStockVariants();
    }

    @PostMapping("/coupons")
    public Coupon createCoupon(Authentication auth, @RequestBody Coupon coupon) {
        UUID actorId = (UUID) auth.getPrincipal();
        Coupon saved = couponRepository.save(coupon);
        auditService.record(actorId, "CREATE_COUPON", "COUPON", saved.getCode(),
                "Created promotional code " + saved.getCode());
        return saved;
    }

    @GetMapping("/cancel-requests")
    public List<CancelRequest> listCancelRequests() {
        return cancelRequestRepository.findAllByOrderByCreatedAtDesc();
    }

    @GetMapping("/reports/sales.csv")
    public ResponseEntity<byte[]> exportSalesCsv(Authentication auth) {
        UUID actorId = (UUID) auth.getPrincipal();
        String csv = reportExportService.exportOrdersCsv();
        auditService.record(actorId, "EXPORT_SALES_REPORT", "REPORT", "sales.csv",
                "Exported marketplace sales report to Excel-compatible UTF-8 CSV");
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"yours-studio-sales-report.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }
}
