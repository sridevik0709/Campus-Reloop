package com.campusmart.controller;

import com.campusmart.exception.ItemAlreadySoldException;
import com.campusmart.exception.LowBallOfferException;
import com.campusmart.item.ItemListingParser;
import com.campusmart.marketplace.ShelfMatrix;
import com.campusmart.service.AuthService;
import com.campusmart.service.MarketplaceService;
import com.campusmart.user.UserEntity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/items")
public class ItemController {

    private final MarketplaceService marketplaceService;
    private final AuthService authService;

    public ItemController(MarketplaceService marketplaceService, AuthService authService) {
        this.marketplaceService = marketplaceService;
        this.authService = authService;
    }

    @GetMapping
    public ResponseEntity<List<MarketplaceService.ItemSummaryDTO>> listItems(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String itemType,
            @RequestParam(required = false) String subject,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Integer admissionBatch,
            @RequestParam(required = false) Boolean includeCrossDepartment,
            @RequestParam(required = false) Double minPrice,
            @RequestParam(required = false) Double maxPrice,
            @RequestParam(required = false) String condition,
            @RequestParam(required = false) Boolean rescueOnly,
            @RequestParam(required = false) Boolean donationOnly,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "newest") String sort
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        return ResponseEntity.ok(marketplaceService.searchAndFilterItemsForViewer(
                viewer, search, category, itemType, subject, semester, department,
                admissionBatch, includeCrossDepartment,
                minPrice, maxPrice, condition, rescueOnly, donationOnly, status, sort
        ));
    }

    @GetMapping("/{id:\\d+}")
    public ResponseEntity<MarketplaceService.ItemSummaryDTO> getItem(@PathVariable Long id) {
        return ResponseEntity.ok(marketplaceService.getItemDetail(id));
    }

    @PostMapping
    public ResponseEntity<MarketplaceService.ItemSummaryDTO> createItem(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @Valid @RequestBody MarketplaceService.CreateItemRequest request
    ) {
        UserEntity seller = authService.requireUser(authHeader);
        return ResponseEntity.status(HttpStatus.CREATED).body(marketplaceService.createItem(seller, request));
    }

    @PutMapping("/{id:\\d+}")
    public ResponseEntity<MarketplaceService.ItemSummaryDTO> updateItem(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @RequestBody MarketplaceService.UpdateItemRequest request
    ) {
        UserEntity seller = authService.requireUser(authHeader);
        return ResponseEntity.ok(marketplaceService.updateItem(seller, id, request));
    }

    @DeleteMapping("/{id:\\d+}")
    public ResponseEntity<Map<String, Object>> deleteItem(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity seller = authService.requireUser(authHeader);
        marketplaceService.deleteItem(seller, id);
        return ResponseEntity.ok(Map.of("deleted", true, "itemId", id, "message", "Listing removed successfully."));
    }

    @PatchMapping("/{id:\\d+}/mark-sold")
    public ResponseEntity<MarketplaceService.ItemSummaryDTO> markAsSold(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) throws ItemAlreadySoldException {
        UserEntity seller = authService.requireUser(authHeader);
        return ResponseEntity.ok(marketplaceService.markAsSold(seller, id));
    }

    @PostMapping("/{id:\\d+}/buy")
    public ResponseEntity<MarketplaceService.PurchaseResponse> purchaseItem(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) throws ItemAlreadySoldException {
        UserEntity buyer = authService.requireUser(authHeader);
        return ResponseEntity.ok(marketplaceService.purchaseItem(buyer, id));
    }

    @PostMapping("/{id:\\d+}/negotiate")
    public ResponseEntity<MarketplaceService.NegotiationResponse> negotiatePrice(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @Valid @RequestBody NegotiateRequest request
    ) throws ItemAlreadySoldException, LowBallOfferException {
        UserEntity buyer = authService.requireUser(authHeader);
        return ResponseEntity.ok(marketplaceService.negotiatePrice(buyer, id, request.offeredPrice()));
    }

    @PostMapping("/parse")
    public ResponseEntity<ItemListingParser.ParsedItemData> parsePipeFormat(
            @Valid @RequestBody ParseRequest request
    ) {
        return ResponseEntity.ok(marketplaceService.parsePipeFormat(request.rawLine()));
    }

    @GetMapping("/shelf-matrix")
    public ResponseEntity<Map<String, Object>> getShelfMatrix() {
        return ResponseEntity.ok(Map.of(
                "maxListings", com.campusmart.item.StudyItem.MAX_LISTINGS,
                "totalItemsListed", marketplaceService.getTotalItemsListedCounter(),
                "rows", marketplaceService.getShelfMatrixSnapshot()
        ));
    }

    @GetMapping("/my")
    public ResponseEntity<List<MarketplaceService.ItemSummaryDTO>> getMyListings(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserEntity seller = authService.requireUser(authHeader);
        return ResponseEntity.ok(marketplaceService.getMyListings(seller));
    }

    @GetMapping("/match")
    public ResponseEntity<List<MarketplaceService.ItemSummaryDTO>> matchResources(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String subject,
            @RequestParam(required = false) String itemType,
            @RequestParam(required = false) Boolean includeCrossDepartment
    ) {
        UserEntity viewer = authService.optionalUser(authHeader);
        return ResponseEntity.ok(marketplaceService.matchAcademicResourcesForViewer(
                viewer, department, semester, subject, itemType, includeCrossDepartment
        ));
    }

    @PostMapping("/{id:\\d+}/inquiries")
    public ResponseEntity<MarketplaceService.ItemInquiryDTO> createInquiry(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id,
            @Valid @RequestBody MarketplaceService.CreateInquiryRequest request
    ) {
        UserEntity sender = authService.requireUser(authHeader);
        return ResponseEntity.status(HttpStatus.CREATED).body(marketplaceService.createInquiry(sender, id, request));
    }

    @GetMapping("/{id:\\d+}/inquiries")
    public ResponseEntity<List<MarketplaceService.ItemInquiryDTO>> getItemInquiries(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity viewer = authService.requireUser(authHeader);
        return ResponseEntity.ok(marketplaceService.getInquiriesForItem(viewer, id));
    }

    @GetMapping("/inquiries/my")
    public ResponseEntity<List<MarketplaceService.ItemInquiryDTO>> getMyInquiries(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserEntity user = authService.requireUser(authHeader);
        return ResponseEntity.ok(marketplaceService.getMyInquiries(user));
    }

    @PatchMapping("/inquiries/{inquiryId:\\d+}")
    public ResponseEntity<MarketplaceService.ItemInquiryDTO> respondToInquiry(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long inquiryId,
            @Valid @RequestBody MarketplaceService.RespondInquiryRequest request
    ) {
        UserEntity seller = authService.requireUser(authHeader);
        return ResponseEntity.ok(marketplaceService.respondToInquiry(seller, inquiryId, request));
    }

    public record NegotiateRequest(@NotNull @Positive(message = "Offer must be positive") Double offeredPrice) {}
    public record ParseRequest(@NotBlank(message = "Provide text in NAME|CONDITION|PRICE format") String rawLine) {}
}
