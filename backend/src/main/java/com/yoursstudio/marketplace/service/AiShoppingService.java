package com.yoursstudio.marketplace.service;

import com.yoursstudio.marketplace.domain.Product;
import com.yoursstudio.marketplace.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/**
 * AI Product Recommendation & Bilingual (Myanmar + English) Fashion Shopping Assistant.
 */
@Service
@RequiredArgsConstructor
public class AiShoppingService {

    public record AssistantReply(String replyMy, String replyEn, List<Product> suggestedProducts) {}

    private final ProductRepository productRepository;

    public List<Product> recommendProducts(String preferredBrand, Long maxBudgetMmk, int limit) {
        return productRepository.findByActiveTrueOrderByCreatedAtDesc().stream()
                .filter(p -> maxBudgetMmk == null || p.effectivePriceMmk() <= maxBudgetMmk)
                .sorted(Comparator.comparingDouble((Product p) -> {
                    double score = p.getRatingAvg().doubleValue() * 20.0 + p.getSoldCount() * 0.25;
                    if (p.isFeatured()) score += 15;
                    if (preferredBrand != null && p.getBrand().equalsIgnoreCase(preferredBrand)) score += 35;
                    return -score;
                }))
                .limit(limit)
                .toList();
    }

    public AssistantReply chatWithStylist(String query) {
        String q = query == null ? "" : query.toLowerCase(Locale.ROOT);
        List<Product> catalog = productRepository.findByActiveTrueOrderByCreatedAtDesc();

        if (q.contains("cod") || q.contains("deposit") || q.contains("စရန်") || q.contains("mmqr")) {
            return new AssistantReply(
                    "Yours Studio တွင် MMQR Dynamic QR, KBZPay, WavePay တို့ဖြင့် အလိုအလျောက် ငွေပေးချေနိုင်ပါသည်။ Cash on Delivery (COD) အတွက် ၁၀၀,၀၀၀ ကျပ်အောက် အော်ဒါများတွင် စရန် ၅,၀၀၀ ကျပ် နှင့် ၁၀၀,၀၀၀ ကျပ်နှင့်အထက် အော်ဒါများတွင် စရန် ၁၀,၀၀၀ ကျပ် ကြိုတင်ပေးချေရပါမည်။",
                    "Yours Studio supports instant verification via Dynamic MMQR, KBZPay, and WavePay. For Cash on Delivery (COD), orders under 100,000 MMK require a 5,000 MMK deposit, and orders of 100,000 MMK or above require a 10,000 MMK deposit.",
                    catalog.stream().limit(2).toList()
            );
        }

        List<Product> matches = catalog.stream()
                .filter(p -> p.getNameEn().toLowerCase(Locale.ROOT).contains(q)
                        || p.getNameMy().contains(query != null ? query : "")
                        || p.getBrand().toLowerCase(Locale.ROOT).contains(q))
                .limit(3)
                .toList();

        List<Product> suggestions = matches.isEmpty() ? recommendProducts(null, null, 3) : matches;
        return new AssistantReply(
                "သင့်စတိုင်နှင့် အသင့်တော်ဆုံး Yours Studio ဖက်ရှင်ပစ္စည်းများကို ရွေးချယ်ပေးထားပါသည်။ Size Guide နှင့် လက်ကျန်အရေအတွက်ကိုပါ တိုက်ရိုက်ကြည့်ရှုနိုင်ပါသည်။",
                "Here are top Yours Studio pieces curated for your request. You can inspect live stock per size/color and check our Myanmar Size Guide on each item.",
                suggestions
        );
    }
}
