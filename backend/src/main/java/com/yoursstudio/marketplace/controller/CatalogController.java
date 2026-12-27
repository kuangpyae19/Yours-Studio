package com.yoursstudio.marketplace.controller;

import com.yoursstudio.marketplace.domain.Product;
import com.yoursstudio.marketplace.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor
public class CatalogController {

    private final ProductRepository productRepository;

    @GetMapping
    public List<Product> listProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) Long minPrice,
            @RequestParam(required = false) Long maxPrice,
            @RequestParam(required = false, defaultValue = "false") boolean inStockOnly,
            @RequestParam(required = false, defaultValue = "newest") String sort
    ) {
        Comparator<Product> comparator = switch (sort) {
            case "price_asc" -> Comparator.comparingLong(Product::effectivePriceMmk);
            case "price_desc" -> Comparator.comparingLong(Product::effectivePriceMmk).reversed();
            case "popularity" -> Comparator.comparingInt(Product::getSoldCount).reversed();
            default -> Comparator.comparing(Product::getCreatedAt).reversed();
        };

        return productRepository.findByActiveTrueOrderByCreatedAtDesc().stream()
                .filter(p -> q == null || q.isBlank()
                        || p.getNameEn().toLowerCase(Locale.ROOT).contains(q.toLowerCase(Locale.ROOT))
                        || p.getNameMy().contains(q)
                        || p.getBrand().toLowerCase(Locale.ROOT).contains(q.toLowerCase(Locale.ROOT)))
                .filter(p -> categoryId == null || p.getCategoryId().equals(categoryId))
                .filter(p -> brand == null || brand.isBlank() || p.getBrand().equalsIgnoreCase(brand))
                .filter(p -> minPrice == null || p.effectivePriceMmk() >= minPrice)
                .filter(p -> maxPrice == null || p.effectivePriceMmk() <= maxPrice)
                .filter(p -> !inStockOnly || p.getVariants().stream().anyMatch(v -> v.getStockQty() > 0))
                .sorted(comparator)
                .toList();
    }

    @GetMapping("/{slug}")
    public ResponseEntity<Product> getProductBySlug(@PathVariable String slug) {
        return productRepository.findBySlug(slug)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
