package com.yoursstudio.marketplace.service;

import com.yoursstudio.marketplace.domain.*;
import com.yoursstudio.marketplace.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {

    public record CheckoutItemInput(UUID variantId, int quantity) {}
    public record CheckoutRequest(
            List<CheckoutItemInput> items,
            PaymentMethod paymentMethod,
            String depositWalletProvider,
            String couponCode,
            String recipientName,
            String phone,
            String region,
            String township,
            String streetAddress
    ) {}
    public record CheckoutResult(Order order, Payment dynamicPayment) {}

    private final OrderRepository orderRepository;
    private final ProductVariantRepository variantRepository;
    private final CouponRepository couponRepository;
    private final UserRepository userRepository;
    private final CancelRequestRepository cancelRequestRepository;
    private final MmqrPaymentService mmqrPaymentService;
    private final NotificationService notificationService;

    @Transactional
    public CheckoutResult createOrder(UUID customerId, CheckoutRequest req) {
        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new IllegalArgumentException("Authenticated customer account required before shopping"));

        long subtotal = 0L;
        Order order = Order.builder()
                .orderNumber("YS-" + (100000 + (int) (Math.random() * 899999)))
                .customer(customer)
                .status(OrderStatus.AWAITING_PAYMENT)
                .paymentMethod(req.paymentMethod())
                .couponCode(req.couponCode())
                .shippingRecipient(req.recipientName())
                .shippingPhone(req.phone())
                .shippingRegion(req.region())
                .shippingTownship(req.township())
                .shippingStreet(req.streetAddress())
                .build();

        for (CheckoutItemInput itemInput : req.items()) {
            ProductVariant variant = variantRepository.findById(itemInput.variantId())
                    .orElseThrow(() -> new IllegalArgumentException("Product variant not found"));
            if (variant.getStockQty() < itemInput.quantity()) {
                throw new IllegalStateException("Insufficient stock for SKU " + variant.getSku());
            }
            variant.setStockQty(variant.getStockQty() - itemInput.quantity());
            variantRepository.save(variant);

            Product product = variant.getProduct();
            long unitPrice = product.effectivePriceMmk();
            long lineTotal = unitPrice * itemInput.quantity();
            subtotal += lineTotal;

            order.getItems().add(OrderItem.builder()
                    .order(order)
                    .productId(product.getId())
                    .variantId(variant.getId())
                    .sellerId(product.getSeller().getId())
                    .productNameEn(product.getNameEn())
                    .productNameMy(product.getNameMy())
                    .size(variant.getSize())
                    .colorName(variant.getColorName())
                    .unitPriceMmk(unitPrice)
                    .quantity(itemInput.quantity())
                    .lineTotalMmk(lineTotal)
                    .build());

            if (variant.isLowStock()) {
                notificationService.sendNotification(
                        product.getSeller().getOwner().getId(),
                        "SELLER",
                        "LOW_STOCK",
                        "Low Stock Alert: " + product.getNameEn(),
                        "လက်ကျန်နည်းနေသည့် သတိပေးချက် - " + product.getNameMy(),
                        "Variant " + variant.getSize() + " / " + variant.getColorName() + " has only " + variant.getStockQty() + " left.",
                        variant.getSize() + " / " + variant.getColorName() + " လက်ကျန် " + variant.getStockQty() + " ခုသာ ကျန်ပါတော့သည်။",
                        "/seller/inventory"
                );
            }
        }

        long discount = calculateCouponDiscount(req.couponCode(), subtotal);
        long shippingFee = calculateShippingFee(req.region(), subtotal - discount);
        long grandTotal = Math.max(0L, subtotal - discount + shippingFee);

        long depositRequired = 0L;
        long codRemaining = 0L;
        if (req.paymentMethod() == PaymentMethod.COD) {
            // Policy: < 100,000 MMK => 5,000 MMK deposit; >= 100,000 MMK => 10,000 MMK deposit
            depositRequired = mmqrPaymentService.calculateCodDeposit(grandTotal);
            codRemaining = Math.max(0L, grandTotal - depositRequired);
        }

        order.setSubtotalMmk(subtotal);
        order.setDiscountMmk(discount);
        order.setShippingFeeMmk(shippingFee);
        order.setGrandTotalMmk(grandTotal);
        order.setDepositRequiredMmk(depositRequired);
        order.setCodRemainingMmk(codRemaining);

        Order savedOrder = orderRepository.save(order);
        Payment dynamicPayment = mmqrPaymentService.createDynamicQrPayment(savedOrder, req.depositWalletProvider());
        return new CheckoutResult(savedOrder, dynamicPayment);
    }

    /**
     * Policy: Full refund cancellation requests are permitted for Prepaid orders prior to shipment.
     * Cash on Delivery (COD) orders cannot claim a refund on the 5,000 / 10,000 MMK mandatory deposit.
     */
    @Transactional
    public CancelRequest requestOrderCancellation(UUID customerId, UUID orderId, String reason) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new IllegalArgumentException("Order not found"));

        if (!order.getCustomer().getId().equals(customerId)) {
            throw new SecurityException("Not authorized to cancel this order");
        }
        if (order.getPaymentMethod() == PaymentMethod.COD) {
            throw new IllegalStateException(
                    "Order cancellation refund is only available for fully prepaid orders. " +
                    "COD deposits (5,000 MMK under 100,000 MMK / 10,000 MMK for 100,000 MMK+) are non-refundable."
            );
        }
        if (order.getStatus() == OrderStatus.PROCESSING
                || order.getStatus() == OrderStatus.SHIPPED
                || order.getStatus() == OrderStatus.OUT_FOR_DELIVERY
                || order.getStatus() == OrderStatus.DELIVERED) {
            throw new IllegalStateException("Cannot cancel an order once it is in PROCESSING or has been dispatched");
        }

        order.setStatus(OrderStatus.CANCEL_REQUESTED);
        order.setUpdatedAt(Instant.now());
        orderRepository.save(order);

        CancelRequest request = CancelRequest.builder()
                .order(order)
                .customer(order.getCustomer())
                .reason(reason)
                .refundableMmk(order.getPaidAmountMmk())
                .forfeitedDeposit(0L)
                .status("PENDING")
                .build();

        return cancelRequestRepository.save(request);
    }

    private long calculateCouponDiscount(String code, long subtotal) {
        if (code == null || code.isBlank()) return 0L;
        return couponRepository.findByCodeIgnoreCaseAndActiveTrue(code.trim())
                .filter(c -> c.getExpiresAt().isAfter(Instant.now()) && subtotal >= c.getMinOrderMmk())
                .map(c -> {
                    long raw = "PERCENTAGE".equals(c.getDiscountType())
                            ? (subtotal * c.getDiscountValue()) / 100L
                            : c.getDiscountValue();
                    return c.getMaxDiscountMmk() != null ? Math.min(raw, c.getMaxDiscountMmk()) : raw;
                })
                .orElse(0L);
    }

    private long calculateShippingFee(String region, long netAmount) {
        if (netAmount >= 120_000L) return 0L; // Free nationwide delivery above 120,000 MMK
        if (region != null && region.toLowerCase().contains("yangon")) return 2_500L;
        if (region != null && region.toLowerCase().contains("mandalay")) return 3_500L;
        return 4_500L;
    }
}
