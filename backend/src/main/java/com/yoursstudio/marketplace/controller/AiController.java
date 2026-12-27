package com.yoursstudio.marketplace.controller;

import com.yoursstudio.marketplace.domain.Product;
import com.yoursstudio.marketplace.service.AiShoppingService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
public class AiController {

    public record ChatInput(String message) {}

    private final AiShoppingService aiShoppingService;

    @GetMapping("/recommendations")
    public List<Product> recommendations(
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) Long maxBudgetMmk,
            @RequestParam(defaultValue = "6") int limit
    ) {
        return aiShoppingService.recommendProducts(brand, maxBudgetMmk, limit);
    }

    @PostMapping("/assistant")
    public AiShoppingService.AssistantReply assistant(@RequestBody ChatInput input) {
        return aiShoppingService.chatWithStylist(input.message());
    }
}
