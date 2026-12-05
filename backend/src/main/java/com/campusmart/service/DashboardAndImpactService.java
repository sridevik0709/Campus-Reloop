package com.campusmart.service;

import com.campusmart.deal.TransactionEntity;
import com.campusmart.item.ItemEntity;
import com.campusmart.item.StudyItem;
import com.campusmart.pricing.FairPriceCalculator;
import com.campusmart.repository.AcademicResourceRepository;
import com.campusmart.repository.BidRepository;
import com.campusmart.repository.ExchangeCreditRepository;
import com.campusmart.repository.ExchangeRequestRepository;
import com.campusmart.repository.ItemRepository;
import com.campusmart.repository.LabManualRepository;
import com.campusmart.repository.TransactionRepository;
import com.campusmart.repository.UserRepository;
import com.campusmart.user.UserEntity;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;

/**
 * Computes real student dashboard summaries, environmental impact statistics,
 * and contributor leaderboards directly from MySQL database records.
 */
@Service
public class DashboardAndImpactService {

    private final ItemRepository itemRepository;
    private final BidRepository bidRepository;
    private final TransactionRepository transactionRepository;
    private final ExchangeCreditRepository exchangeCreditRepository;
    private final UserRepository userRepository;
    private final MarketplaceService marketplaceService;
    private final ExchangeRequestRepository exchangeRequestRepository;
    private final AcademicResourceRepository academicResourceRepository;
    private final LabManualRepository labManualRepository;

    public DashboardAndImpactService(
            ItemRepository itemRepository,
            BidRepository bidRepository,
            TransactionRepository transactionRepository,
            ExchangeCreditRepository exchangeCreditRepository,
            UserRepository userRepository,
            MarketplaceService marketplaceService,
            ExchangeRequestRepository exchangeRequestRepository,
            AcademicResourceRepository academicResourceRepository,
            LabManualRepository labManualRepository
    ) {
        this.itemRepository = itemRepository;
        this.bidRepository = bidRepository;
        this.transactionRepository = transactionRepository;
        this.exchangeCreditRepository = exchangeCreditRepository;
        this.userRepository = userRepository;
        this.marketplaceService = marketplaceService;
        this.exchangeRequestRepository = exchangeRequestRepository;
        this.academicResourceRepository = academicResourceRepository;
        this.labManualRepository = labManualRepository;
    }

    public StudentDashboardDTO getStudentDashboard(UserEntity user) {
        long listedItems = itemRepository.countBySellerId(user.getId());
        long soldItems = itemRepository.countBySellerIdAndAvailabilityStatus(user.getId(), "SOLD")
                + itemRepository.countBySellerIdAndAvailabilityStatus(user.getId(), "EXCHANGED")
                + itemRepository.countBySellerIdAndAvailabilityStatus(user.getId(), "DONATED");
        long activeBids = bidRepository.countByBidderIdAndStatus(user.getId(), "ACTIVE");
        Integer exchangeCredits = exchangeCreditRepository.getBalanceByUserId(user.getId());

        List<TransactionDTO> recentTransactions = transactionRepository
                .findTop10ByBuyerIdOrSellerIdOrderByCreatedAtDesc(user.getId(), user.getId())
                .stream()
                .map(this::toTransactionDto)
                .toList();

        List<MarketplaceService.ItemSummaryDTO> recommended = marketplaceService
                .matchAcademicResourcesForViewer(user, user.getDepartment(), user.getSemester(), null, null, null)
                .stream()
                .filter(item -> !item.seller().id().equals(user.getId()))
                .limit(6)
                .toList();

        return new StudentDashboardDTO(
                user.getId(),
                user.getName(),
                user.getUsn(),
                user.getDepartment(),
                user.getSemester(),
                listedItems,
                soldItems,
                activeBids,
                exchangeCredits != null ? exchangeCredits : 0,
                recentTransactions,
                recommended
        );
    }

    /**
     * Computes all impact metrics directly from database records (no hardcoded figures).
     */
    public ImpactReportDTO getImpactReport() {
        List<TransactionEntity> allTransactions = transactionRepository.findAllByOrderByCreatedAtDesc();
        List<ItemEntity> allItems = itemRepository.findAll();

        long booksReused = allTransactions.stream()
                .filter(tx -> {
                    String type = tx.getItem().getItemType();
                    return "TEXTBOOK".equalsIgnoreCase(type) || "REFERENCE_BOOK".equalsIgnoreCase(type);
                })
                .count();

        long labKitsReused = allTransactions.stream()
                .filter(tx -> "LAB_KIT".equalsIgnoreCase(tx.getItem().getItemType()))
                .count();

        long stationeryReused = allTransactions.stream()
                .filter(tx -> "STATIONERY".equalsIgnoreCase(tx.getItem().getItemType()))
                .count();

        Set<Long> benefitedUserIds = new HashSet<>();
        for (TransactionEntity tx : allTransactions) {
            benefitedUserIds.add(tx.getBuyer().getId());
            benefitedUserIds.add(tx.getSeller().getId());
        }

        long itemsDonated = allItems.stream()
                .filter(item -> Boolean.TRUE.equals(item.getDonation()))
                .count();

        Double totalSavingsRaw = transactionRepository.sumTotalSavings();
        double estimatedMoneySaved = FairPriceCalculator.roundToTwoDecimals(totalSavingsRaw != null ? totalSavingsRaw : 0.0);

        long activeListingsCount = itemRepository.countByAvailabilityStatus("AVAILABLE");

        List<LeaderboardEntryDTO> leaderboard = buildLeaderboard(allItems, allTransactions);

        List<MarketplaceService.ItemSummaryDTO> rescueItems = allItems.stream()
                .filter(i -> "AVAILABLE".equalsIgnoreCase(i.getAvailabilityStatus()) && Boolean.TRUE.equals(i.getSemesterRescue()))
                .limit(6)
                .map(marketplaceService::toItemSummary)
                .toList();

        long totalItemsReused = booksReused + labKitsReused + stationeryReused;
        long totalSuccessfulExchanges = exchangeRequestRepository.countByStatusIgnoreCase("ACCEPTED");
        long academicResourcesShared = academicResourceRepository.count();
        long labManualsShared = labManualRepository.count();

        return new ImpactReportDTO(
                totalItemsReused,
                totalSuccessfulExchanges,
                booksReused,
                labKitsReused,
                stationeryReused,
                benefitedUserIds.size(),
                itemsDonated,
                academicResourcesShared,
                labManualsShared,
                estimatedMoneySaved,
                activeListingsCount,
                StudyItem.MAX_LISTINGS,
                StudyItem.getTotalItemsListed(),
                allTransactions.stream().limit(8).map(this::toTransactionDto).toList(),
                leaderboard,
                rescueItems
        );
    }

    private List<LeaderboardEntryDTO> buildLeaderboard(List<ItemEntity> allItems, List<TransactionEntity> allTransactions) {
        List<UserEntity> users = userRepository.findAll();
        List<LeaderboardEntryDTO> entries = new ArrayList<>();

        for (UserEntity user : users) {
            long listed = allItems.stream().filter(i -> i.getSeller().getId().equals(user.getId())).count();
            long donated = allItems.stream().filter(i -> i.getSeller().getId().equals(user.getId()) && Boolean.TRUE.equals(i.getDonation())).count();
            long completedDeals = allTransactions.stream().filter(t -> t.getSeller().getId().equals(user.getId())).count();
            Integer creditsObj = exchangeCreditRepository.getBalanceByUserId(user.getId());
            int credits = creditsObj != null ? creditsObj : 0;

            long impactScore = (listed * 10L) + (donated * 25L) + (completedDeals * 15L) + credits;
            entries.add(new LeaderboardEntryDTO(
                    user.getId(),
                    user.getName(),
                    user.getUsn(),
                    user.getDepartment(),
                    user.getSemester(),
                    listed,
                    donated,
                    completedDeals,
                    credits,
                    impactScore
            ));
        }

        entries.sort(Comparator.comparingLong(LeaderboardEntryDTO::impactScore).reversed());
        return entries;
    }

    private TransactionDTO toTransactionDto(TransactionEntity tx) {
        return new TransactionDTO(
                tx.getId(),
                tx.getItem().getId(),
                tx.getItem().getName(),
                tx.getItem().getItemType(),
                tx.getBuyer().getId(),
                tx.getBuyer().getName(),
                tx.getSeller().getId(),
                tx.getSeller().getName(),
                tx.getTransactionType(),
                tx.getFinalPrice(),
                tx.getOriginalPrice(),
                tx.getSavings(),
                tx.getCreatedAt()
        );
    }

    public record TransactionDTO(
            Long id,
            Long itemId,
            String itemName,
            String itemType,
            Long buyerId,
            String buyerName,
            Long sellerId,
            String sellerName,
            String transactionType,
            Double finalPrice,
            Double originalPrice,
            Double savings,
            LocalDateTime createdAt
    ) {}

    public record StudentDashboardDTO(
            Long userId,
            String name,
            String usn,
            String department,
            Integer semester,
            long listedItemsCount,
            long soldItemsCount,
            long activeBidsCount,
            int exchangeCredits,
            List<TransactionDTO> recentTransactions,
            List<MarketplaceService.ItemSummaryDTO> recommendedResources
    ) {}

    public record LeaderboardEntryDTO(
            Long userId,
            String name,
            String usn,
            String department,
            Integer semester,
            long resourcesListed,
            long resourcesDonated,
            long completedDeals,
            int exchangeCredits,
            long impactScore
    ) {}

    public record ImpactReportDTO(
            long totalItemsReused,
            long totalSuccessfulExchanges,
            long booksReused,
            long labKitsReused,
            long stationeryReused,
            long studentsBenefited,
            long itemsDonated,
            long academicResourcesShared,
            long labManualsShared,
            double estimatedMoneySaved,
            long activeListingsCount,
            int maxListingsLimit,
            int staticTotalItemsListed,
            List<TransactionDTO> recentTransactions,
            List<LeaderboardEntryDTO> leaderboard,
            List<MarketplaceService.ItemSummaryDTO> semesterRescueItems
    ) {}
}
