package com.campusmart.controller;

import com.campusmart.item.ItemCondition;
import com.campusmart.pricing.FairPriceCalculator;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/pricing")
public class PricingController {

    private final FairPriceCalculator calculator = new FairPriceCalculator();

    @PostMapping("/calculate")
    public ResponseEntity<FairPriceCalculator.PricingBreakdown> calculateFairPrice(
            @Valid @RequestBody PricingRequest request
    ) {
        ItemCondition cond = request.condition() != null ? request.condition() : ItemCondition.GOOD;
        return ResponseEntity.ok(calculator.calculateBreakdown(
                request.itemType(),
                request.itemName(),
                request.originalPrice(),
                request.semestersUsed(),
                cond,
                request.subject()
        ));
    }

    public record PricingRequest(
            String itemType,
            String itemName,
            @NotNull @Positive(message = "Original price must be > 0") Double originalPrice,
            @NotNull @Min(0) @Max(12) Integer semestersUsed,
            ItemCondition condition,
            String subject
    ) {}
}
