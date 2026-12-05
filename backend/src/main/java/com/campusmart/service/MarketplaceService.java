package com.campusmart.service;

import com.campusmart.bidding.BidEntity;
import com.campusmart.deal.MarketplaceDeal;
import com.campusmart.deal.TransactionEntity;
import com.campusmart.exception.ItemAlreadySoldException;
import com.campusmart.exception.LowBallOfferException;
import com.campusmart.exception.ResourceNotFoundException;
import com.campusmart.exception.UnauthorizedActionException;
import com.campusmart.exchange.ExchangeCreditEntity;
import com.campusmart.interfaces.Negotiable;
import com.campusmart.item.*;
import com.campusmart.marketplace.ShelfMatrix;
import com.campusmart.pricing.FairPriceCalculator;
import com.campusmart.repository.BidRepository;
import com.campusmart.repository.ExchangeCreditRepository;
import com.campusmart.repository.ItemInquiryRepository;
import com.campusmart.repository.ItemRepository;
import com.campusmart.repository.TransactionRepository;
import com.campusmart.user.UserEntity;
import jakarta.annotation.PostConstruct;
import jakarta.validation.constraints.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class MarketplaceService {

    private final ItemRepository itemRepository;
    private final BidRepository bidRepository;
    private final TransactionRepository transactionRepository;
    private final ExchangeCreditRepository exchangeCreditRepository;
    private final ShelfMatrix shelfMatrix;
    private final DepartmentService departmentService;
    private final ItemInquiryRepository itemInquiryRepository;
    private final NotificationService notificationService;

    private final ConcurrentHashMap<Long, Object> itemLocks = new ConcurrentHashMap<>();
    private final ItemListingParser itemListingParser = new ItemListingParser();
    private final FairPriceCalculator fairPriceCalculator = new FairPriceCalculator();

    public MarketplaceService(
            ItemRepository itemRepository,
            BidRepository bidRepository,
            TransactionRepository transactionRepository,
            ExchangeCreditRepository exchangeCreditRepository,
            ShelfMatrix shelfMatrix
    ) {
        this(itemRepository, bidRepository, transactionRepository, exchangeCreditRepository, shelfMatrix, null, null, null);
    }

    public MarketplaceService(
            ItemRepository itemRepository,
            BidRepository bidRepository,
            TransactionRepository transactionRepository,
            ExchangeCreditRepository exchangeCreditRepository,
            ShelfMatrix shelfMatrix,
            DepartmentService departmentService
    ) {
        this(itemRepository, bidRepository, transactionRepository, exchangeCreditRepository, shelfMatrix, departmentService, null, null);
    }

    @Autowired
    public MarketplaceService(
            ItemRepository itemRepository,
            BidRepository bidRepository,
            TransactionRepository transactionRepository,
            ExchangeCreditRepository exchangeCreditRepository,
            ShelfMatrix shelfMatrix,
            DepartmentService departmentService,
            ItemInquiryRepository itemInquiryRepository,
            NotificationService notificationService
    ) {
        this.itemRepository = itemRepository;
        this.bidRepository = bidRepository;
        this.transactionRepository = transactionRepository;
        this.exchangeCreditRepository = exchangeCreditRepository;
        this.shelfMatrix = shelfMatrix;
        this.departmentService = departmentService;
        this.itemInquiryRepository = itemInquiryRepository;
        this.notificationService = notificationService;
    }

    @PostConstruct
    public void syncShelfMatrixFromDatabase() {
        List<ItemEntity> all = itemRepository.findAll();
        List<StudyItem> domainItems = all.stream()
                .filter(item -> "AVAILABLE".equalsIgnoreCase(item.getAvailabilityStatus()))
                .map(this::toDomainStudyItem)
                .toList();
        shelfMatrix.rebuildFromItems(domainItems);
    }

    /**
     * Converts a persisted ItemEntity into the appropriate StudyItem subclass
     * (Textbook, ReferenceTextbook, LabKit, StationeryItem) for OOP polymorphism.
     */
    public StudyItem toDomainStudyItem(ItemEntity entity) {
        double orig = entity.getOriginalPrice() != null ? entity.getOriginalPrice() : 0.0;
        int semUsed = entity.getSemestersUsed() != null ? entity.getSemestersUsed() : 1;
        ItemCondition cond = entity.getCondition() != null ? entity.getCondition() : ItemCondition.GOOD;
        String type = entity.getItemType() != null ? entity.getItemType().toUpperCase() : "TEXTBOOK";

        StudyItem domainItem = switch (type) {
            case "REFERENCE_BOOK", "REFERENCE_TEXTBOOK" ->
                    new ReferenceTextbook(entity.getId(), entity.getName(), orig, cond, entity.getSubject(), semUsed, true, "REF-" + entity.getId());
            case "LAB_KIT" ->
                    new LabKit(entity.getName(), orig, cond, entity.getSubject(), semUsed,
                            entity.getConditionReport() == null || !"Needs Repair".equalsIgnoreCase(entity.getConditionReport().getWorkingStatus()));
            case "STATIONERY" ->
                    new StationeryItem(entity.getName(), orig, cond, entity.getSubject(), semUsed);
            default ->
                    new Textbook(entity.getId(), entity.getName(), orig, cond, entity.getSubject(), semUsed, "Faculty Edition", "Campus Standard");
        };
        domainItem.setItemId(entity.getId());
        domainItem.setSold(!"AVAILABLE".equalsIgnoreCase(entity.getAvailabilityStatus()));
        if (entity.getConditionReport() != null) {
            domainItem.setConditionReport(entity.getConditionReport().toDomainReport(entity.getName()));
        }
        return domainItem;
    }

    public List<ItemSummaryDTO> searchAndFilterItems(
            String search,
            String category,
            String itemType,
            String subject,
            Integer semester,
            String department,
            Double minPrice,
            Double maxPrice,
            String condition,
            Boolean rescueOnly,
            Boolean donationOnly,
            String status,
            String sort
    ) {
        return searchAndFilterItemsForViewer(
                null, search, category, itemType, subject, semester, department,
                null, null, minPrice, maxPrice, condition, rescueOnly, donationOnly, status, sort
        );
    }

    public List<ItemSummaryDTO> searchAndFilterItemsForViewer(
            UserEntity viewer,
            String search,
            String category,
            String itemType,
            String subject,
            Integer semester,
            String department,
            Integer admissionBatch,
            Boolean includeCrossDepartment,
            Double minPrice,
            Double maxPrice,
            String condition,
            Boolean rescueOnly,
            Boolean donationOnly,
            String status,
            String sort
    ) {
        List<ItemEntity> all = itemRepository.findAll();
        String normalizedDeptFilter = (department != null && !department.isBlank() && !"ALL".equalsIgnoreCase(department))
                ? normalizeDept(department)
                : null;

        List<ItemEntity> filtered = all.stream()
                .filter(item -> isItemVisibleToViewer(item, viewer, includeCrossDepartment))
                .filter(item -> {
                    if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                        if (!status.equalsIgnoreCase(item.getAvailabilityStatus())) return false;
                    } else if (status == null || status.isBlank()) {
                        if (!"AVAILABLE".equalsIgnoreCase(item.getAvailabilityStatus())) return false;
                    }
                    if (search != null && !search.isBlank()) {
                        String q = search.trim().toLowerCase();
                        boolean match = item.getName().toLowerCase().contains(q)
                                || item.getSubject().toLowerCase().contains(q)
                                || item.getDepartment().toLowerCase().contains(q)
                                || (item.getDescription() != null && item.getDescription().toLowerCase().contains(q));
                        if (!match) return false;
                    }
                    if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
                        if (!item.getCategory().equalsIgnoreCase(category.trim())) return false;
                    }
                    if (itemType != null && !itemType.isBlank() && !"ALL".equalsIgnoreCase(itemType)) {
                        if (!item.getItemType().equalsIgnoreCase(itemType.trim())) return false;
                    }
                    if (subject != null && !subject.isBlank() && !"ALL".equalsIgnoreCase(subject)) {
                        if (!item.getSubject().toLowerCase().contains(subject.trim().toLowerCase())) return false;
                    }
                    if (semester != null && semester > 0) {
                        if (!semester.equals(item.getSemester())) return false;
                    }
                    if (normalizedDeptFilter != null) {
                        if (!normalizedDeptFilter.equalsIgnoreCase(normalizeDept(item.getDepartment()))) return false;
                    }
                    if (admissionBatch != null && admissionBatch > 0) {
                        if (!admissionBatch.equals(resolveAdmissionBatch(item))) return false;
                    }
                    if (minPrice != null && item.getExpectedPrice() < minPrice) return false;
                    if (maxPrice != null && item.getExpectedPrice() > maxPrice) return false;
                    if (condition != null && !condition.isBlank() && !"ALL".equalsIgnoreCase(condition)) {
                        if (!item.getCondition().name().equalsIgnoreCase(condition.trim())) return false;
                    }
                    if (Boolean.TRUE.equals(rescueOnly) && !Boolean.TRUE.equals(item.getSemesterRescue())) return false;
                    if (Boolean.TRUE.equals(donationOnly) && !Boolean.TRUE.equals(item.getDonation())) return false;
                    return true;
                })
                .sorted(resolveComparator(sort))
                .toList();

        return filtered.stream().map(this::toItemSummary).toList();
    }

    /**
     * Enforces department-wise feed isolation & administrator visibility policies:
     * - Students see resources from their own department by default.
     * - Cross-department resources only appear when the student opted in (or department policy allows),
     *   the item itself is publicly shared, AND both source/viewer departments permit cross-department browsing.
     */
    public boolean isItemVisibleToViewer(ItemEntity item, UserEntity viewer, Boolean includeCrossDepartmentOverride) {
        if (viewer == null || "ADMIN".equalsIgnoreCase(viewer.getRole())) {
            return true;
        }
        String viewerDept = normalizeDept(viewer.getDepartment());
        String itemDept = normalizeDept(item.getDepartment());
        if (viewerDept.equalsIgnoreCase(itemDept)) {
            return true;
        }
        if (Boolean.FALSE.equals(includeCrossDepartmentOverride)) {
            return false;
        }

        boolean crossFeedAllowed = departmentService != null
                ? departmentService.isCrossDepartmentFeedEnabledForStudent(viewer)
                : viewer.isAllowCrossDepartmentFeed();

        if (!crossFeedAllowed) {
            return false;
        }
        if (!item.isPubliclyShared()) {
            return false;
        }
        return departmentService == null || departmentService.isDepartmentCrossBrowsePermitted(itemDept);
    }

    private String normalizeDept(String codeOrAlias) {
        if (codeOrAlias == null) {
            return "";
        }
        if (departmentService != null) {
            return departmentService.normalizeDepartmentCode(codeOrAlias);
        }
        return codeOrAlias.trim().toUpperCase();
    }

    private Integer resolveAdmissionBatch(ItemEntity item) {
        if (item.getAdmissionBatch() != null) {
            return item.getAdmissionBatch();
        }
        if (item.getSeller() != null && item.getSeller().getAdmissionYear() != null) {
            return item.getSeller().getAdmissionYear();
        }
        return item.getSeller() != null ? AuthService.inferAdmissionYearFromUsn(item.getSeller().getUsn()) : 2025;
    }

    private Comparator<ItemEntity> resolveComparator(String sort) {
        if ("price_asc".equalsIgnoreCase(sort)) {
            return Comparator.comparingDouble(ItemEntity::getExpectedPrice);
        }
        if ("price_desc".equalsIgnoreCase(sort)) {
            return Comparator.comparingDouble(ItemEntity::getExpectedPrice).reversed();
        }
        return Comparator.comparing(ItemEntity::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder()));
    }

    public ItemSummaryDTO getItemDetail(Long id) {
        ItemEntity item = itemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Academic resource with ID " + id + " was not found."));
        return toItemSummary(item);
    }

    @Transactional
    public ItemSummaryDTO createItem(UserEntity seller, CreateItemRequest req) {
        long activeCount = itemRepository.countByAvailabilityStatus("AVAILABLE");
        if (activeCount >= StudyItem.MAX_LISTINGS) {
            throw new IllegalStateException("Marketplace listing limit reached (MAX_LISTINGS = " + StudyItem.MAX_LISTINGS + ").");
        }

        ItemCondition condition = req.condition() != null ? req.condition() : ItemCondition.GOOD;
        boolean isDonation = Boolean.TRUE.equals(req.donation());
        int semUsed = req.semestersUsed() != null ? req.semestersUsed() : 1;

        // Calculate Java fair resale price using Dynamic Method Dispatch + recursive depreciation
        FairPriceCalculator.PricingBreakdown breakdown = fairPriceCalculator.calculateBreakdown(
                req.itemType(),
                req.name(),
                req.originalPrice(),
                semUsed,
                condition,
                req.subject()
        );

        double expectedPrice = isDonation ? 0.0 : (req.expectedPrice() != null && req.expectedPrice() >= 0
                ? FairPriceCalculator.roundToTwoDecimals(req.expectedPrice())
                : breakdown.suggestedResalePrice());

        ItemEntity entity = new ItemEntity();
        entity.setSeller(seller);
        entity.setName(req.name().trim());
        entity.setItemType(req.itemType().trim().toUpperCase());
        entity.setCategory(resolveCategoryLabel(req.category(), req.itemType()));
        entity.setSubject(req.subject().trim());
        String canonicalDept = normalizeDept(req.department());
        entity.setDepartment(canonicalDept);
        entity.setSemester(req.semester());
        Integer batch = req.admissionBatch() != null
                ? req.admissionBatch()
                : (seller.getAdmissionYear() != null ? seller.getAdmissionYear() : AuthService.inferAdmissionYearFromUsn(seller.getUsn()));
        entity.setAdmissionBatch(batch);
        boolean defaultPublicShare = departmentService != null && departmentService.isPublicSharingDefaultForDepartment(canonicalDept);
        entity.setPubliclyShared(req.publiclyShared() != null ? req.publiclyShared() : defaultPublicShare);
        entity.setOriginalPrice(FairPriceCalculator.roundToTwoDecimals(req.originalPrice()));
        entity.setExpectedPrice(expectedPrice);
        entity.setResalePrice(isDonation ? 0.0 : breakdown.suggestedResalePrice());
        entity.setSemestersUsed(semUsed);
        entity.setCondition(condition);
        entity.setDescription(req.description() != null ? req.description().trim() : "");
        entity.setImageUrl(req.imageUrl() != null && !req.imageUrl().isBlank() ? req.imageUrl().trim() : defaultImageForType(entity.getItemType()));
        entity.setAvailabilityStatus("AVAILABLE");
        entity.setDonation(isDonation);
        entity.setSemesterRescue(Boolean.TRUE.equals(req.semesterRescue()));
        entity.setBiddingEnabled(!isDonation && (req.biddingEnabled() == null || req.biddingEnabled()));
        entity.setBiddingEndsAt(LocalDateTime.now().plusHours(72));
        entity.setNegotiable(!isDonation && (req.negotiable() == null || req.negotiable()));

        ConditionReportEntity report = new ConditionReportEntity();
        report.setPhysicalCondition(req.physicalCondition() != null && !req.physicalCondition().isBlank()
                ? req.physicalCondition().trim()
                : condition.getDisplayLabel());
        report.setMissingPages(req.missingPages() != null ? Math.max(0, req.missingPages()) : 0);
        report.setHasHandwrittenNotes(Boolean.TRUE.equals(req.handwrittenNotes()) || condition == ItemCondition.ANNOTATED);
        report.setMissingComponents(req.missingComponents() != null && !req.missingComponents().isBlank()
                ? req.missingComponents().trim()
                : "None");
        report.setWorkingStatus(req.workingStatus() != null && !req.workingStatus().isBlank()
                ? req.workingStatus().trim()
                : "Fully Working");
        report.setPassportNotes(req.passportNotes());
        entity.setConditionReport(report);

        ItemEntity saved = itemRepository.save(entity);
        StudyItem domainItem = toDomainStudyItem(saved);
        int[] coord = shelfMatrix.placeOnShelf(domainItem);
        if (coord[0] >= 0) {
            saved.setShelfRow(coord[0]);
            saved.setShelfCol(coord[1]);
            saved = itemRepository.save(saved);
        }

        // Reward Exchange Credits immediately when listing a donated academic resource
        if (isDonation) {
            awardCredits(seller, 25, "Donated academic resource: " + saved.getName(), "DONATION_LISTING", saved.getId());
        }

        return toItemSummary(saved);
    }

    @Transactional
    public ItemSummaryDTO updateItem(UserEntity currentUser, Long itemId, UpdateItemRequest req) {
        ItemEntity entity = itemRepository.findByIdForUpdate(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Item not found: " + itemId));

        if (!entity.getSeller().getId().equals(currentUser.getId())) {
            throw new UnauthorizedActionException("Only the owner of this listing can edit it.");
        }

        if (req.name() != null && !req.name().isBlank()) entity.setName(req.name().trim());
        if (req.subject() != null && !req.subject().isBlank()) entity.setSubject(req.subject().trim());
        if (req.department() != null && !req.department().isBlank()) entity.setDepartment(req.department().trim().toUpperCase());
        if (req.semester() != null) entity.setSemester(req.semester());
        if (req.condition() != null) entity.setCondition(req.condition());
        if (req.expectedPrice() != null && req.expectedPrice() >= 0) {
            entity.setExpectedPrice(Boolean.TRUE.equals(entity.getDonation()) ? 0.0 : FairPriceCalculator.roundToTwoDecimals(req.expectedPrice()));
        }
        if (req.description() != null) entity.setDescription(req.description().trim());
        if (req.semesterRescue() != null) entity.setSemesterRescue(req.semesterRescue());
        if (req.negotiable() != null) entity.setNegotiable(req.negotiable());

        if (entity.getConditionReport() != null) {
            if (req.physicalCondition() != null && !req.physicalCondition().isBlank()) {
                entity.getConditionReport().setPhysicalCondition(req.physicalCondition().trim());
            }
            if (req.missingPages() != null) {
                entity.getConditionReport().setMissingPages(Math.max(0, req.missingPages()));
            }
            if (req.handwrittenNotes() != null) {
                entity.getConditionReport().setHasHandwrittenNotes(req.handwrittenNotes());
            }
            if (req.missingComponents() != null) {
                entity.getConditionReport().setMissingComponents(req.missingComponents().trim());
            }
            if (req.workingStatus() != null && !req.workingStatus().isBlank()) {
                entity.getConditionReport().setWorkingStatus(req.workingStatus().trim());
            }
        }

        StudyItem recalculated = toDomainStudyItem(entity);
        if (!Boolean.TRUE.equals(entity.getDonation())) {
            entity.setResalePrice(recalculated.calculateResaleValue());
        }

        ItemEntity saved = itemRepository.save(entity);
        syncShelfMatrixFromDatabase();
        return toItemSummary(saved);
    }

    @Transactional
    public void deleteItem(UserEntity currentUser, Long itemId) {
        ItemEntity entity = itemRepository.findByIdForUpdate(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Item not found: " + itemId));

        if (!entity.getSeller().getId().equals(currentUser.getId())) {
            throw new UnauthorizedActionException("Only the seller who listed this item can delete it.");
        }

        shelfMatrix.removeFromShelf(itemId);
        itemRepository.delete(entity);
        syncShelfMatrixFromDatabase();
    }

    @Transactional
    public ItemSummaryDTO markAsSold(UserEntity currentUser, Long itemId) throws ItemAlreadySoldException {
        ItemEntity entity = itemRepository.findByIdForUpdate(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Item not found: " + itemId));

        if (!entity.getSeller().getId().equals(currentUser.getId())) {
            throw new UnauthorizedActionException("Only the seller can mark this listing as sold.");
        }
        if (!"AVAILABLE".equalsIgnoreCase(entity.getAvailabilityStatus())) {
            throw new ItemAlreadySoldException(entity.getId(), entity.getName());
        }

        entity.setAvailabilityStatus("SOLD");
        ItemEntity saved = itemRepository.save(entity);
        shelfMatrix.removeFromShelf(itemId);
        return toItemSummary(saved);
    }

    /**
     * Thread-safe and DB-locked purchase operation preventing duplicate concurrent sales.
     * Demonstrates ItemAlreadySoldException via MarketplaceDeal.completePurchase().
     */
    @Transactional(rollbackFor = Exception.class)
    public PurchaseResponse purchaseItem(UserEntity buyer, Long itemId) throws ItemAlreadySoldException {
        Object lock = itemLocks.computeIfAbsent(itemId, k -> new Object());
        synchronized (lock) {
            ItemEntity entity = itemRepository.findByIdForUpdate(itemId)
                    .orElseThrow(() -> new ResourceNotFoundException("Item not found: " + itemId));

            if (entity.getSeller().getId().equals(buyer.getId())) {
                throw new IllegalArgumentException("You cannot purchase your own listed resource.");
            }

            StudyItem domainItem = toDomainStudyItem(entity);
            domainItem.setSold(!"AVAILABLE".equalsIgnoreCase(entity.getAvailabilityStatus()));

            // Throws ItemAlreadySoldException if already SOLD/EXCHANGED/DONATED
            MarketplaceDeal deal = new MarketplaceDeal(domainItem, buyer.getName());
            deal.completePurchase();

            boolean isDonation = Boolean.TRUE.equals(entity.getDonation()) || entity.getExpectedPrice() == 0.0;
            double finalPrice = isDonation ? 0.0 : entity.getExpectedPrice();
            double savings = Math.max(0.0, FairPriceCalculator.roundToTwoDecimals(entity.getOriginalPrice() - finalPrice));

            entity.setAvailabilityStatus(isDonation ? "DONATED" : "SOLD");
            itemRepository.save(entity);
            shelfMatrix.removeFromShelf(itemId);

            TransactionEntity tx = new TransactionEntity();
            tx.setItem(entity);
            tx.setBuyer(buyer);
            tx.setSeller(entity.getSeller());
            tx.setTransactionType(isDonation ? "DONATION" : "PURCHASE");
            tx.setFinalPrice(finalPrice);
            tx.setOriginalPrice(entity.getOriginalPrice());
            tx.setSavings(savings);
            TransactionEntity savedTx = transactionRepository.save(tx);

            return new PurchaseResponse(
                    savedTx.getId(),
                    entity.getId(),
                    entity.getName(),
                    tx.getTransactionType(),
                    finalPrice,
                    savings,
                    isDonation ? "Donation claimed! Resource added to your academic journey." : "Purchase confirmed! Savings of ₹" + String.format("%.2f", savings) + " unlocked."
            );
        }
    }

    /**
     * Evaluates and applies a price negotiation using the Negotiable interface
     * and throws LowBallOfferException / ItemAlreadySoldException when violated.
     */
    @Transactional(rollbackFor = Exception.class)
    public NegotiationResponse negotiatePrice(UserEntity buyer, Long itemId, double offeredPrice)
            throws ItemAlreadySoldException, LowBallOfferException {
        Object lock = itemLocks.computeIfAbsent(itemId, k -> new Object());
        synchronized (lock) {
            ItemEntity entity = itemRepository.findByIdForUpdate(itemId)
                    .orElseThrow(() -> new ResourceNotFoundException("Item not found: " + itemId));

            if (!"AVAILABLE".equalsIgnoreCase(entity.getAvailabilityStatus())) {
                throw new ItemAlreadySoldException(entity.getId(), entity.getName());
            }
            if (entity.getSeller().getId().equals(buyer.getId())) {
                throw new IllegalArgumentException("You cannot negotiate on your own listing.");
            }
            if (!Boolean.TRUE.equals(entity.getNegotiable()) || Boolean.TRUE.equals(entity.getDonation())) {
                throw new IllegalArgumentException("This listing is fixed/donation and is not open to price negotiation.");
            }

            StudyItem domainItem = toDomainStudyItem(entity);
            double listedPrice = entity.getExpectedPrice();
            double minAcceptable = Negotiable.calculateMinimumAcceptablePrice(listedPrice);
            String interfaceEvaluation = domainItem.evaluateNegotiation(offeredPrice, listedPrice);

            if (offeredPrice < minAcceptable) {
                throw new LowBallOfferException(offeredPrice, minAcceptable);
            }

            // Record offer as a bid if below listed price, or instant negotiated deal if >= listedPrice
            if (offeredPrice >= listedPrice) {
                entity.setAvailabilityStatus("SOLD");
                itemRepository.save(entity);
                shelfMatrix.removeFromShelf(itemId);

                double savings = Math.max(0.0, FairPriceCalculator.roundToTwoDecimals(entity.getOriginalPrice() - offeredPrice));
                TransactionEntity tx = new TransactionEntity();
                tx.setItem(entity);
                tx.setBuyer(buyer);
                tx.setSeller(entity.getSeller());
                tx.setTransactionType("NEGOTIATED_SALE");
                tx.setFinalPrice(FairPriceCalculator.roundToTwoDecimals(offeredPrice));
                tx.setOriginalPrice(entity.getOriginalPrice());
                tx.setSavings(savings);
                transactionRepository.save(tx);

                return new NegotiationResponse(true, FairPriceCalculator.roundToTwoDecimals(offeredPrice), minAcceptable, interfaceEvaluation);
            }

            BidEntity offerBid = new BidEntity();
            offerBid.setItem(entity);
            offerBid.setBidder(buyer);
            offerBid.setBidAmount(FairPriceCalculator.roundToTwoDecimals(offeredPrice));
            offerBid.setStatus("ACTIVE");
            bidRepository.save(offerBid);

            return new NegotiationResponse(false, FairPriceCalculator.roundToTwoDecimals(offeredPrice), minAcceptable, interfaceEvaluation);
        }
    }

    public List<ItemSummaryDTO> getMyListings(UserEntity seller) {
        return itemRepository.findBySellerIdOrderByCreatedAtDesc(seller.getId())
                .stream()
                .map(this::toItemSummary)
                .toList();
    }

    public List<ItemSummaryDTO> matchAcademicResources(String department, Integer semester, String subject, String itemType) {
        return matchAcademicResourcesForViewer(null, department, semester, subject, itemType, null);
    }

    public List<ItemSummaryDTO> matchAcademicResourcesForViewer(
            UserEntity viewer,
            String department,
            Integer semester,
            String subject,
            String itemType,
            Boolean includeCrossDepartment
    ) {
        String deptFilter = (department != null && !department.isBlank() && !"ALL".equalsIgnoreCase(department))
                ? normalizeDept(department)
                : (viewer != null ? normalizeDept(viewer.getDepartment()) : null);

        boolean allowCrossDept = viewer != null
                && !Boolean.FALSE.equals(includeCrossDepartment)
                && (departmentService != null ? departmentService.isCrossDepartmentFeedEnabledForStudent(viewer) : viewer.isAllowCrossDepartmentFeed());

        List<ItemEntity> available = itemRepository.findByAvailabilityStatusOrderByCreatedAtDesc("AVAILABLE");
        return available.stream()
                .filter(item -> isItemVisibleToViewer(item, viewer, includeCrossDepartment))
                .filter(item -> {
                    // Enforce strict own-department matching unless cross-department browsing is explicitly opted in
                    if (deptFilter != null && !allowCrossDept) {
                        return deptFilter.equalsIgnoreCase(normalizeDept(item.getDepartment()));
                    }
                    return true;
                })
                .map(item -> {
                    int score = 0;
                    if (deptFilter != null && normalizeDept(item.getDepartment()).equalsIgnoreCase(deptFilter)) score += 40;
                    if (semester != null && semester.equals(item.getSemester())) score += 30;
                    if (subject != null && !subject.isBlank() && item.getSubject().toLowerCase().contains(subject.trim().toLowerCase())) score += 25;
                    if (itemType != null && !itemType.isBlank() && !"ALL".equalsIgnoreCase(itemType) && item.getItemType().equalsIgnoreCase(itemType.trim())) score += 10;
                    if (viewer != null && viewer.getAdmissionYear() != null && resolveAdmissionBatch(item) < viewer.getAdmissionYear()) score += 5;
                    return Map.entry(item, score);
                })
                .filter(entry -> entry.getValue() > 0)
                .sorted(Map.Entry.<ItemEntity, Integer>comparingByValue().reversed())
                .limit(8)
                .map(entry -> toItemSummary(entry.getKey()))
                .toList();
    }

    public ItemListingParser.ParsedItemData parsePipeFormat(String rawInput) {
        return itemListingParser.parsePipeFormat(rawInput);
    }

    public List<ShelfMatrix.ShelfCategoryRow> getShelfMatrixSnapshot() {
        return shelfMatrix.snapshotMatrix();
    }

    public int getTotalItemsListedCounter() {
        return StudyItem.getTotalItemsListed();
    }

    public void awardCredits(UserEntity user, int delta, String reason, String refType, Long refId) {
        Integer currentBalance = exchangeCreditRepository.getBalanceByUserId(user.getId());
        int nextBalance = (currentBalance != null ? currentBalance : 0) + delta;
        ExchangeCreditEntity entry = new ExchangeCreditEntity();
        entry.setUser(user);
        entry.setCreditsDelta(delta);
        entry.setBalanceAfter(nextBalance);
        entry.setReason(reason);
        entry.setReferenceType(refType);
        entry.setReferenceId(refId);
        exchangeCreditRepository.save(entry);
    }

    public ItemSummaryDTO toItemSummary(ItemEntity entity) {
        List<BidEntity> bids = bidRepository.findByItemIdOrderByBidAmountDescCreatedAtDesc(entity.getId());
        double highestBid = bids.isEmpty() ? 0.0 : bids.get(0).getBidAmount();
        String highestBidderName = bids.isEmpty() ? null : bids.get(0).getBidder().getName();

        Item.ConditionReport domainReport = entity.getConditionReport() != null
                ? entity.getConditionReport().toDomainReport(entity.getName())
                : new Item(entity.getName()).new ConditionReport(entity.getCondition().getDisplayLabel(), 0, false, "None", "Fully Working");

        String formattedSummary = ItemListingParser.formatItemDetails(
                entity.getName(),
                entity.getCondition(),
                entity.getExpectedPrice()
        );

        double minimumNegotiableFloor = Negotiable.calculateMinimumAcceptablePrice(entity.getExpectedPrice());

        List<JourneyStepDTO> journey = buildJourneyTimeline(entity);

        return new ItemSummaryDTO(
                entity.getId(),
                entity.getName(),
                entity.getItemType(),
                entity.getCategory(),
                entity.getSubject(),
                normalizeDept(entity.getDepartment()),
                entity.getSemester(),
                resolveAdmissionBatch(entity),
                entity.isPubliclyShared(),
                entity.getOriginalPrice(),
                entity.getExpectedPrice(),
                entity.getResalePrice(),
                entity.getSemestersUsed(),
                entity.getCondition().name(),
                entity.getCondition().getDisplayLabel(),
                entity.getDescription(),
                entity.getImageUrl(),
                entity.getAvailabilityStatus(),
                Boolean.TRUE.equals(entity.getDonation()),
                Boolean.TRUE.equals(entity.getSemesterRescue()),
                Boolean.TRUE.equals(entity.getBiddingEnabled()),
                entity.getBiddingEndsAt(),
                Boolean.TRUE.equals(entity.getNegotiable()),
                minimumNegotiableFloor,
                entity.getShelfRow(),
                entity.getShelfCol(),
                entity.getCreatedAt(),
                highestBid,
                highestBidderName,
                bids.size(),
                formattedSummary,
                new SellerDTO(
                        entity.getSeller().getId(),
                        entity.getSeller().getUsn(),
                        entity.getSeller().getName(),
                        normalizeDept(entity.getSeller().getDepartment()),
                        entity.getSeller().getSemester(),
                        entity.getSeller().getAdmissionYear()
                ),
                new ConditionReportDTO(
                        domainReport.getPhysicalCondition(),
                        domainReport.getMissingPages(),
                        domainReport.getHandwrittenNotes(),
                        domainReport.getMissingComponents(),
                        domainReport.getWorkingStatus(),
                        entity.getConditionReport() != null ? entity.getConditionReport().getPassportNotes() : "",
                        domainReport.formatConditionDetails()
                ),
                journey
        );
    }

    private List<JourneyStepDTO> buildJourneyTimeline(ItemEntity item) {
        String status = item.getAvailabilityStatus();
        boolean reused = !"AVAILABLE".equalsIgnoreCase(status);
        return List.of(
                new JourneyStepDTO("First Owner", item.getSeller().getName() + " (" + item.getDepartment() + " Sem " + item.getSeller().getSemester() + ")", true),
                new JourneyStepDTO("Listed on Campus ReLoop", "Shelf [" + item.getShelfRow() + "][" + item.getShelfCol() + "] • " + item.getCondition().getDisplayLabel(), true),
                new JourneyStepDTO(
                        Boolean.TRUE.equals(item.getDonation()) ? "Claimed by Junior" : "Purchased / Exchanged by Junior",
                        reused ? "Completed (" + status + ")" : "Open for bids & claims",
                        reused
                ),
                new JourneyStepDTO("Reused", reused ? "Carbon & textbook cost saved!" : "Ready for next semester", reused)
        );
    }

    private String resolveCategoryLabel(String category, String itemType) {
        if (category != null && !category.isBlank()) {
            return category.trim();
        }
        return switch (itemType.trim().toUpperCase()) {
            case "LAB_KIT" -> "Laboratory Zone";
            case "STATIONERY" -> "Engineering Store";
            default -> "Digital Library";
        };
    }

    private String defaultImageForType(String itemType) {
        return switch (itemType) {
            case "LAB_KIT" -> "/assets/lab-kit-card.svg";
            case "STATIONERY" -> "/assets/stationery-card.svg";
            case "REFERENCE_BOOK" -> "/assets/reference-book-card.svg";
            default -> "/assets/textbook-card.svg";
        };
    }

    public record CreateItemRequest(
            @NotBlank(message = "Item name is required") String name,
            @NotBlank(message = "Item type is required") String itemType,
            String category,
            @NotBlank(message = "Subject is required") String subject,
            @NotBlank(message = "Department is required") String department,
            @NotNull @Min(1) @Max(8) Integer semester,
            @NotNull @Positive(message = "Original price must be > 0") Double originalPrice,
            Double expectedPrice,
            @Min(0) @Max(12) Integer semestersUsed,
            ItemCondition condition,
            String description,
            String imageUrl,
            Boolean donation,
            Boolean semesterRescue,
            Boolean biddingEnabled,
            Boolean negotiable,
            String physicalCondition,
            Integer missingPages,
            Boolean handwrittenNotes,
            String missingComponents,
            String workingStatus,
            String passportNotes,
            Integer admissionBatch,
            Boolean publiclyShared
    ) {}

    public record UpdateItemRequest(
            String name,
            String subject,
            String department,
            Integer semester,
            ItemCondition condition,
            Double expectedPrice,
            String description,
            Boolean semesterRescue,
            Boolean negotiable,
            String physicalCondition,
            Integer missingPages,
            Boolean handwrittenNotes,
            String missingComponents,
            String workingStatus
    ) {}

    public record SellerDTO(Long id, String usn, String name, String department, Integer semester, Integer admissionYear) {}

    public record ConditionReportDTO(
            String physicalCondition,
            Integer missingPages,
            Boolean handwrittenNotes,
            String missingComponents,
            String workingStatus,
            String passportNotes,
            String formattedPassport
    ) {}

    public record JourneyStepDTO(String stage, String detail, boolean completed) {}

    public record ItemSummaryDTO(
            Long id,
            String name,
            String itemType,
            String category,
            String subject,
            String department,
            Integer semester,
            Integer admissionBatch,
            boolean publiclyShared,
            Double originalPrice,
            Double expectedPrice,
            Double resalePrice,
            Integer semestersUsed,
            String condition,
            String conditionLabel,
            String description,
            String imageUrl,
            String availabilityStatus,
            boolean donation,
            boolean semesterRescue,
            boolean biddingEnabled,
            LocalDateTime biddingEndsAt,
            boolean negotiable,
            Double minimumNegotiableFloor,
            Integer shelfRow,
            Integer shelfCol,
            LocalDateTime createdAt,
            Double highestBid,
            String highestBidderName,
            int bidCount,
            String formattedSummary,
            SellerDTO seller,
            ConditionReportDTO conditionReport,
            List<JourneyStepDTO> journeyTimeline
    ) {}

    public record PurchaseResponse(
            Long transactionId,
            Long itemId,
            String itemName,
            String transactionType,
            double finalPrice,
            double savings,
            String message
    ) {}

    public record NegotiationResponse(
            boolean acceptedImmediately,
            double offeredPrice,
            double minimumAllowedFloor,
            String message
    ) {}

    @Transactional
    public ItemInquiryDTO createInquiry(UserEntity sender, Long itemId, CreateInquiryRequest req) {
        ItemEntity item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Academic item not found: " + itemId));

        if (item.getSeller().getId().equals(sender.getId())) {
            throw new IllegalArgumentException("You cannot send a purchase request or inquiry to your own listing.");
        }
        String type = (req.inquiryType() != null && "PURCHASE_REQUEST".equalsIgnoreCase(req.inquiryType().trim()))
                ? "PURCHASE_REQUEST"
                : "SELLER_MESSAGE";

        if ("PURCHASE_REQUEST".equals(type) && !"AVAILABLE".equalsIgnoreCase(item.getAvailabilityStatus())) {
            throw new IllegalStateException("This listing is already " + item.getAvailabilityStatus() + ".");
        }
        if (req.offeredPrice() != null && req.offeredPrice() < 0) {
            throw new IllegalArgumentException("Offered price cannot be negative.");
        }

        ItemInquiryEntity inquiry = new ItemInquiryEntity();
        inquiry.setItem(item);
        inquiry.setSender(sender);
        inquiry.setRecipient(item.getSeller());
        inquiry.setInquiryType(type);
        inquiry.setOfferedPrice(req.offeredPrice());
        inquiry.setMessage(req.message().trim());
        inquiry.setStatus("OPEN");
        ItemInquiryEntity saved = itemInquiryRepository.save(inquiry);

        if (notificationService != null) {
            String notifTitle = "PURCHASE_REQUEST".equals(type)
                    ? "New Purchase Request: " + item.getName()
                    : "New Seller Message: " + item.getName();
            String notifMsg = sender.getName() + " (" + sender.getUsn() + "): " + req.message().trim();
            notificationService.notify(
                    item.getSeller(),
                    type,
                    notifTitle,
                    notifMsg,
                    "/items/" + item.getId()
            );
        }

        return toInquiryDto(saved);
    }

    @Transactional(readOnly = true)
    public List<ItemInquiryDTO> getInquiriesForItem(UserEntity viewer, Long itemId) {
        ItemEntity item = itemRepository.findById(itemId)
                .orElseThrow(() -> new ResourceNotFoundException("Academic item not found: " + itemId));
        boolean isSeller = item.getSeller().getId().equals(viewer.getId());
        return itemInquiryRepository.findByItemIdOrderByCreatedAtDesc(itemId).stream()
                .filter(inq -> isSeller || inq.getSender().getId().equals(viewer.getId()))
                .map(this::toInquiryDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ItemInquiryDTO> getMyInquiries(UserEntity user) {
        return itemInquiryRepository.findBySenderIdOrRecipientIdOrderByCreatedAtDesc(user.getId(), user.getId())
                .stream()
                .map(this::toInquiryDto)
                .toList();
    }

    @Transactional
    public ItemInquiryDTO respondToInquiry(UserEntity seller, Long inquiryId, RespondInquiryRequest req) {
        ItemInquiryEntity inquiry = itemInquiryRepository.findById(inquiryId)
                .orElseThrow(() -> new ResourceNotFoundException("Inquiry or purchase request not found: " + inquiryId));
        if (!inquiry.getRecipient().getId().equals(seller.getId())) {
            throw new UnauthorizedActionException("Only the item seller can respond to this request.");
        }
        String nextStatus = req.status() != null ? req.status().trim().toUpperCase() : "REPLIED";
        if (!Set.of("ACCEPTED", "DECLINED", "REPLIED").contains(nextStatus)) {
            throw new IllegalArgumentException("Response status must be ACCEPTED, DECLINED, or REPLIED.");
        }
        inquiry.setStatus(nextStatus);
        if (req.sellerReply() != null && !req.sellerReply().isBlank()) {
            inquiry.setSellerReply(req.sellerReply().trim());
        }
        ItemInquiryEntity saved = itemInquiryRepository.save(inquiry);

        if (notificationService != null) {
            notificationService.notify(
                    inquiry.getSender(),
                    "SELLER_MESSAGE",
                    "Seller " + nextStatus.toLowerCase() + " on " + inquiry.getItem().getName(),
                    seller.getName() + " responded"
                            + (saved.getSellerReply() != null ? ": " + saved.getSellerReply() : " (" + nextStatus + ")."),
                    "/items/" + inquiry.getItem().getId()
            );
        }

        return toInquiryDto(saved);
    }

    private ItemInquiryDTO toInquiryDto(ItemInquiryEntity e) {
        return new ItemInquiryDTO(
                e.getId(),
                e.getItem().getId(),
                e.getItem().getName(),
                e.getSender().getId(),
                e.getSender().getName(),
                e.getSender().getUsn(),
                e.getSender().getDepartment(),
                e.getRecipient().getId(),
                e.getRecipient().getName(),
                e.getRecipient().getUsn(),
                e.getInquiryType(),
                e.getOfferedPrice(),
                e.getMessage(),
                e.getStatus(),
                e.getSellerReply(),
                e.getCreatedAt()
        );
    }

    public record CreateInquiryRequest(
            String inquiryType,
            Double offeredPrice,
            @NotBlank(message = "Message is required") @Size(min = 2, max = 600) String message
    ) {}

    public record RespondInquiryRequest(
            String status,
            @Size(max = 600) String sellerReply
    ) {}

    public record ItemInquiryDTO(
            Long id,
            Long itemId,
            String itemName,
            Long senderId,
            String senderName,
            String senderUsn,
            String senderDepartment,
            Long recipientId,
            String recipientName,
            String recipientUsn,
            String inquiryType,
            Double offeredPrice,
            String message,
            String status,
            String sellerReply,
            LocalDateTime createdAt
    ) {}
}
