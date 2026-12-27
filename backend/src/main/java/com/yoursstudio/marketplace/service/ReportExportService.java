package com.yoursstudio.marketplace.service;

import com.yoursstudio.marketplace.domain.Order;
import com.yoursstudio.marketplace.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.StringWriter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReportExportService {

    private final OrderRepository orderRepository;

    public String exportOrdersCsv() {
        List<Order> orders = orderRepository.findAllByOrderByCreatedAtDesc();
        StringWriter writer = new StringWriter();
        // UTF-8 BOM so Microsoft Excel renders Myanmar Unicode text cleanly
        writer.write('\uFEFF');

        CSVFormat format = CSVFormat.DEFAULT.builder()
                .setHeader(
                        "Order Number", "Created At", "Customer", "Region", "Township",
                        "Payment Method", "Status", "Subtotal (MMK)", "Discount (MMK)",
                        "Shipping (MMK)", "Grand Total (MMK)", "Paid / Deposit (MMK)", "COD Remaining (MMK)"
                )
                .build();

        try (CSVPrinter printer = new CSVPrinter(writer, format)) {
            for (Order o : orders) {
                printer.printRecord(
                        o.getOrderNumber(),
                        o.getCreatedAt(),
                        o.getShippingRecipient(),
                        o.getShippingRegion(),
                        o.getShippingTownship(),
                        o.getPaymentMethod(),
                        o.getStatus(),
                        o.getSubtotalMmk(),
                        o.getDiscountMmk(),
                        o.getShippingFeeMmk(),
                        o.getGrandTotalMmk(),
                        o.getPaidAmountMmk(),
                        o.getCodRemainingMmk()
                );
            }
        } catch (IOException e) {
            throw new IllegalStateException("Failed to generate sales CSV export", e);
        }
        return writer.toString();
    }
}
