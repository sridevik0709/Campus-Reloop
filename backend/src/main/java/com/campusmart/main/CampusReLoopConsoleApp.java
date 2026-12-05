package com.campusmart.main;

import com.campusmart.bidding.BiddingConcurrencySimulator;
import com.campusmart.bidding.SharedBiddingBoard;
import com.campusmart.deal.MarketplaceDeal;
import com.campusmart.exception.ItemAlreadySoldException;
import com.campusmart.exception.LowBallOfferException;
import com.campusmart.interfaces.Negotiable;
import com.campusmart.item.*;
import com.campusmart.marketplace.ShelfMatrix;
import com.campusmart.pricing.FairPriceCalculator;
import com.campusmart.service.MarketplaceService;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;

import java.util.ArrayList;
import java.util.List;
import java.util.Scanner;

/**
 * Module 1-5 Console Entrypoint for Campus ReLoop.
 * Reuses the exact same Java domain services (FairPriceCalculator, ShelfMatrix,
 * ItemListingParser, MarketplaceDeal, BiddingConcurrencySimulator) and optionally
 * connects to the Spring/MySQL service layer in non-web mode.
 */
public class CampusReLoopConsoleApp {

    private final ShelfMatrix shelfMatrix;
    private final FairPriceCalculator fairPriceCalculator;
    private final ItemListingParser parser;
    private final BiddingConcurrencySimulator concurrencySimulator;
    private final List<StudyItem> consoleCatalog = new ArrayList<>();
    private MarketplaceService marketplaceService;
    private long nextLocalId = 1001L;

    public CampusReLoopConsoleApp(
            ShelfMatrix shelfMatrix,
            FairPriceCalculator fairPriceCalculator,
            ItemListingParser parser,
            BiddingConcurrencySimulator concurrencySimulator,
            MarketplaceService marketplaceService
    ) {
        this.shelfMatrix = shelfMatrix;
        this.fairPriceCalculator = fairPriceCalculator;
        this.parser = parser;
        this.concurrencySimulator = concurrencySimulator;
        this.marketplaceService = marketplaceService;
        seedConsoleDefaultsIfEmpty();
    }

    public static void main(String[] args) {
        ConfigurableApplicationContext ctx = null;
        ShelfMatrix matrix = new ShelfMatrix();
        MarketplaceService svc = null;

        boolean skipSpring = args != null && List.of(args).contains("--standalone");
        if (!skipSpring) {
            try {
                ctx = new SpringApplicationBuilder(CampusReLoopApplication.class)
                        .web(WebApplicationType.NONE)
                        .properties("spring.main.banner-mode=off", "logging.level.root=WARN")
                        .run(args);
                matrix = ctx.getBean(ShelfMatrix.class);
                svc = ctx.getBean(MarketplaceService.class);
                System.out.println("[Connected to Spring Boot + MySQL Service Layer]");
            } catch (Exception ex) {
                System.out.println("[Database offline or unconfigured — running in standalone OOP service mode]");
            }
        }

        CampusReLoopConsoleApp app = new CampusReLoopConsoleApp(
                matrix,
                new FairPriceCalculator(),
                new ItemListingParser(),
                new BiddingConcurrencySimulator(),
                svc
        );

        try {
            if (args != null && List.of(args).contains("--demo")) {
                app.runAutomatedOopShowcase();
            } else {
                app.runInteractiveMenu();
            }
        } finally {
            if (ctx != null) {
                ctx.close();
            }
        }
    }

    private void seedConsoleDefaultsIfEmpty() {
        if (marketplaceService != null) {
            for (MarketplaceService.ItemSummaryDTO dto : marketplaceService.searchAndFilterItems(
                    null, null, null, null, null, null, null, null, null, null, null, "ALL", "newest")) {
                StudyItem item = new Textbook(dto.id(), dto.name(), dto.originalPrice(),
                        ItemCondition.valueOf(dto.condition()), dto.subject(), dto.semestersUsed(), "Faculty", "Std");
                item.setSold(!"AVAILABLE".equalsIgnoreCase(dto.availabilityStatus()));
                consoleCatalog.add(item);
            }
        }
        if (consoleCatalog.isEmpty()) {
            // Demonstrate overloaded constructors
            StudyItem t1 = new Textbook("JAVA PROGRAMMING", 600.0); // Constructor 1
            t1.setItemId(nextLocalId++);
            StudyItem t2 = new ReferenceTextbook("CLRS ALGORITHMS", 1400.0, ItemCondition.LIKE_NEW, "DAA"); // Constructor 3
            t2.setItemId(nextLocalId++);
            StudyItem k1 = new LabKit("ARDUINO UNO IOT KIT", 2200.0, ItemCondition.GOOD, "Embedded Systems", 2, true);
            k1.setItemId(nextLocalId++);
            StudyItem s1 = new StationeryItem("CASIO FX-991EX CALCULATOR", 1550.0, ItemCondition.LIKE_NEW, "Engineering Math", 1);
            s1.setItemId(nextLocalId++);

            consoleCatalog.addAll(List.of(t1, t2, k1, s1));
            shelfMatrix.rebuildFromItems(consoleCatalog);
        }
    }

    public void runInteractiveMenu() {
        Scanner scanner = new Scanner(System.in);
        boolean running = true;

        System.out.println("\n=======================================================");
        System.out.println("  CAMPUS RELOOP - 3D Academic Resource Marketplace");
        System.out.println("  Team 7: Sri Devi K, Padmini, Shripoorna, T S Ritika");
        System.out.println("=======================================================");

        while (running) {
            printMenu();
            System.out.print("Enter choice (1-9): ");
            String choiceRaw = scanner.nextLine().trim();
            int choice;
            try {
                choice = Integer.parseInt(choiceRaw);
            } catch (NumberFormatException e) {
                System.out.println("Invalid numeric menu option. Please enter 1 to 9.");
                continue;
            }

            // Module 2: Compulsory switch statement menu
            switch (choice) {
                case 1 -> handleAddItem(scanner);
                case 2 -> handleViewAvailableItems();
                case 3 -> handleSearchItem(scanner);
                case 4 -> handleCalculateResalePrice(scanner);
                case 5 -> handlePlaceBidAndExceptions(scanner);
                case 6 -> handleExchangeItem(scanner);
                case 7 -> handleDisplayItemDetails(scanner);
                case 8 -> runMultithreadingDemo();
                case 9 -> {
                    System.out.println("Exiting Campus ReLoop Console. Keep reusing academic resources!");
                    running = false;
                }
                default -> System.out.println("Unknown option '" + choice + "'. Choose between 1 and 9.");
            }
        }
    }

    private void printMenu() {
        System.out.println("\n--- CAMPUS RELOOP OOP CONSOLE MENU ---");
        System.out.println("1. Add item (Interactive or NAME|CONDITION|PRICE format)");
        System.out.println("2. View available items & 2D ShelfMatrix[category][shelf]");
        System.out.println("3. Search item by subject / name");
        System.out.println("4. Calculate resale price (Recursive + Dynamic Dispatch)");
        System.out.println("5. Place bid / Purchase (Custom Exceptions + Negotiable)");
        System.out.println("6. Exchange item");
        System.out.println("7. Display item details (Inner Class ConditionReport & String.format)");
        System.out.println("8. Run Multithreaded Bidding Demo (Buyer1, Buyer2, Seller)");
        System.out.println("9. Exit");
    }

    private void handleAddItem(Scanner scanner) {
        if (StudyItem.getTotalItemsListed() >= StudyItem.MAX_LISTINGS) {
            System.out.println("Cannot add item: MAX_LISTINGS (" + StudyItem.MAX_LISTINGS + ") reached.");
            return;
        }
        System.out.println("Available ItemCondition values: " + ItemCondition.listAllConditions());
        System.out.print("Use quick pipe format (e.g. JAVA|GOOD|250)? (y/n): ");
        String mode = scanner.nextLine().trim();

        try {
            StudyItem newItem;
            if ("y".equalsIgnoreCase(mode)) {
                System.out.print("Enter NAME|CONDITION|PRICE: ");
                String raw = scanner.nextLine();
                ItemListingParser.ParsedItemData parsed = parser.parsePipeFormat(raw);
                newItem = new Textbook(parsed.itemName(), parsed.price(), parsed.condition(), "Java OOP");
                System.out.println("Parsed successfully ->\n" + parsed.formattedDetails());
            } else {
                System.out.print("Type (1=Textbook, 2=ReferenceTextbook, 3=LabKit, 4=Stationery): ");
                String type = scanner.nextLine().trim();
                System.out.print("Item name: ");
                String name = scanner.nextLine().trim();
                System.out.print("Original price (INR): ");
                double origPrice = Double.parseDouble(scanner.nextLine().trim());
                System.out.print("Condition (" + ItemCondition.listAllConditions() + "): ");
                ItemCondition cond = ItemCondition.valueOf(scanner.nextLine().trim().toUpperCase());
                System.out.print("Subject: ");
                String subject = scanner.nextLine().trim();
                System.out.print("Semesters used (0-8): ");
                int sems = Integer.parseInt(scanner.nextLine().trim());

                newItem = switch (type) {
                    case "2" -> new ReferenceTextbook(name, origPrice, cond, subject, sems, true);
                    case "3" -> new LabKit(name, origPrice, cond, subject, sems, true);
                    case "4" -> new StationeryItem(name, origPrice, cond, subject, sems);
                    default -> new Textbook(name, origPrice, cond, subject, sems);
                };
            }
            newItem.setItemId(nextLocalId++);
            int[] slot = shelfMatrix.placeOnShelf(newItem);
            consoleCatalog.add(newItem);
            System.out.printf("Added '%s' at ShelfMatrix[%d][%d]. Total active items (static counter): %d/%d%n",
                    newItem.getItemName(), slot[0], slot[1], StudyItem.getTotalItemsListed(), StudyItem.MAX_LISTINGS);
        } catch (Exception ex) {
            System.out.println("Error adding item: " + ex.getMessage());
        }
    }

    private void handleViewAvailableItems() {
        System.out.println("\n=== 2D ARRAY Listings[category][shelf] ===");
        System.out.printf("Static Counter totalItemsListed = %d | Final MAX_LISTINGS = %d%n",
                StudyItem.getTotalItemsListed(), StudyItem.MAX_LISTINGS);
        for (ShelfMatrix.ShelfCategoryRow row : shelfMatrix.snapshotMatrix()) {
            System.out.println("Row " + row.categoryRow() + " [" + row.categoryLabel() + "] -> Occupied: " + row.occupiedSlots().size());
            for (ShelfMatrix.ShelfSlot slot : row.occupiedSlots()) {
                System.out.printf("   [%d][%d] ID=%d | %s | %s | ₹%.2f | Sold=%s%n",
                        slot.row(), slot.shelf(), slot.itemId(), slot.itemName(), slot.condition(), slot.resaleValue(), slot.sold());
            }
        }
    }

    private void handleSearchItem(Scanner scanner) {
        System.out.print("Enter subject or item keyword: ");
        String query = scanner.nextLine().trim().toLowerCase();
        List<StudyItem> matches = consoleCatalog.stream()
                .filter(i -> i.getItemName().toLowerCase().contains(query) || i.getSubject().toLowerCase().contains(query))
                .toList();
        if (matches.isEmpty()) {
            System.out.println("No resources matched '" + query + "'.");
            return;
        }
        matches.forEach(i -> System.out.printf("ID=%d | %s (%s) | Subject: %s | Resale: ₹%.2f | Sold=%s%n",
                i.getItemId(), i.getItemName(), i.getClass().getSimpleName(), i.getSubject(), i.calculateResaleValue(), i.getSold()));
    }

    private void handleCalculateResalePrice(Scanner scanner) {
        try {
            System.out.print("Original price (INR): ");
            double orig = Double.parseDouble(scanner.nextLine().trim());
            System.out.print("Semesters used (0-10): ");
            int sems = Integer.parseInt(scanner.nextLine().trim());
            System.out.print("Condition (" + ItemCondition.listAllConditions() + "): ");
            ItemCondition cond = ItemCondition.valueOf(scanner.nextLine().trim().toUpperCase());

            // Demonstrate Dynamic Method Dispatch across Textbook and ReferenceTextbook
            FairPriceCalculator.PricingBreakdown tb = fairPriceCalculator.calculateBreakdown(
                    "TEXTBOOK", "Textbook Sample", orig, sems, cond, "OOP Java");
            FairPriceCalculator.PricingBreakdown ref = fairPriceCalculator.calculateBreakdown(
                    "REFERENCE_BOOK", "Reference Sample", orig, sems, cond, "OOP Java");

            System.out.println("\n--- Recursive calculateDepreciation() & Dynamic Method Dispatch ---");
            System.out.printf("Original Price: ₹%.2f | Semesters: %d | Condition: %s%n", orig, sems, cond.name());
            System.out.printf("Textbook (StudyItem -> Textbook):          ₹%.2f (Min Negotiable Floor: ₹%.2f)%n",
                    tb.suggestedResalePrice(), tb.minimumNegotiableFloor());
            System.out.printf("ReferenceBook (StudyItem -> Reference):    ₹%.2f (Min Negotiable Floor: ₹%.2f)%n",
                    ref.suggestedResalePrice(), ref.minimumNegotiableFloor());
        } catch (Exception ex) {
            System.out.println("Calculation error: " + ex.getMessage());
        }
    }

    private void handlePlaceBidAndExceptions(Scanner scanner) {
        if (consoleCatalog.isEmpty()) {
            System.out.println("No items available.");
            return;
        }
        StudyItem target = consoleCatalog.get(0);
        System.out.printf("Target Item: %s | Suggested Resale: ₹%.2f | Sold: %s%n",
                target.getItemName(), target.calculateResaleValue(), target.getSold());
        System.out.print("Action (1=Submit Bid/Offer, 2=Purchase Item): ");
        String action = scanner.nextLine().trim();

        MarketplaceDeal deal = new MarketplaceDeal(target, "Console Student");
        try {
            if ("2".equals(action)) {
                MarketplaceDeal.DealReceipt receipt = deal.completePurchase();
                System.out.println("Purchase success: " + receipt);
            } else {
                System.out.print("Enter offer amount (INR): ");
                double offer = Double.parseDouble(scanner.nextLine().trim());
                if (Boolean.TRUE.equals(target.getSold())) {
                    throw new ItemAlreadySoldException(target.getItemId(), target.getItemName());
                }
                System.out.println(target.evaluateNegotiation(offer, target.calculateResaleValue()));
                double accepted = deal.negotiateOffer(offer);
                System.out.printf("Offer ₹%.2f accepted!%n", accepted);
            }
        } catch (ItemAlreadySoldException | LowBallOfferException ex) {
            System.out.println("CUSTOM EXCEPTION CAUGHT -> " + ex.getClass().getSimpleName() + ": " + ex.getMessage());
        } catch (NumberFormatException ex) {
            System.out.println("Invalid number entered.");
        } finally {
            System.out.println("[finally block executed: Bidding/purchase attempt audited for " + target.getItemName() + "]");
        }
    }

    private void handleExchangeItem(Scanner scanner) {
        List<StudyItem> available = consoleCatalog.stream().filter(i -> !Boolean.TRUE.equals(i.getSold())).toList();
        if (available.size() < 2) {
            System.out.println("Need at least 2 available items to demonstrate an exchange.");
            return;
        }
        available.forEach(i -> System.out.println("ID=" + i.getItemId() + " -> " + i.getItemName()));
        try {
            System.out.print("Enter ID of item you offer: ");
            long offerId = Long.parseLong(scanner.nextLine().trim());
            System.out.print("Enter ID of item you want: ");
            long wantId = Long.parseLong(scanner.nextLine().trim());
            StudyItem offered = available.stream().filter(i -> i.getItemId().equals(offerId)).findFirst().orElseThrow();
            StudyItem wanted = available.stream().filter(i -> i.getItemId().equals(wantId)).findFirst().orElseThrow();
            offered.setSold(Boolean.TRUE);
            wanted.setSold(Boolean.TRUE);
            shelfMatrix.removeFromShelf(offered.getItemId());
            shelfMatrix.removeFromShelf(wanted.getItemId());
            System.out.printf("Exchange confirmed: '%s' <-> '%s'. (+20 Exchange Credits earned!)%n",
                    offered.getItemName(), wanted.getItemName());
        } catch (Exception ex) {
            System.out.println("Exchange failed: " + ex.getMessage());
        }
    }

    private void handleDisplayItemDetails(Scanner scanner) {
        if (consoleCatalog.isEmpty()) {
            System.out.println("Catalog is empty.");
            return;
        }
        System.out.print("Enter item index (0 to " + (consoleCatalog.size() - 1) + "): ");
        int idx;
        try {
            idx = Integer.parseInt(scanner.nextLine().trim());
        } catch (Exception e) {
            idx = 0;
        }
        if (idx < 0 || idx >= consoleCatalog.size()) idx = 0;
        StudyItem item = consoleCatalog.get(idx);
        System.out.println("\n--- String.format() Output ---");
        System.out.println(item.formatItemSummary());
        System.out.println("--- Inner Class Item.ConditionReport ---");
        System.out.println(item.getConditionReport().formatConditionDetails());
    }

    private void runMultithreadingDemo() {
        System.out.println("\n=== MODULE 4: MULTITHREADED BIDDING SIMULATION ===");
        SharedBiddingBoard.SimulationResult result = concurrencySimulator.runSimulation(
                "JAVA PROGRAMMING",
                250.0,
                "StudentBuyerThread1 (Padmini)",
                320.0,
                "StudentBuyerThread2 (Shripoorna)",
                375.0
        );
        result.threadLogs().forEach(System.out::println);
        System.out.printf("Winning Bid: ₹%.2f by %s%n", result.winningBid(), result.winningBidder());
    }

    /**
     * Automated non-interactive demonstration of all OOP concepts for quick verification.
     */
    public void runAutomatedOopShowcase() {
        System.out.println("=== CAMPUS RELOOP AUTOMATED OOP SHOWCASE ===");
        System.out.println("1. String Parsing (JAVA|GOOD|250): " + parser.parsePipeFormat("JAVA|GOOD|250").formattedDetails());
        System.out.println("2. Enum values(): " + ItemCondition.listAllConditions());
        System.out.println("3. Dynamic Method Dispatch:");
        StudyItem item1 = new Textbook("Core Java", 800.0, ItemCondition.GOOD, "OOP", 2);
        StudyItem item2 = new ReferenceTextbook("Effective Java", 800.0, ItemCondition.GOOD, "OOP", 2, true);
        System.out.printf("   Textbook resale: ₹%.2f | ReferenceTextbook resale: ₹%.2f%n",
                item1.calculateResaleValue(), item2.calculateResaleValue());
        System.out.println("4. Negotiable static floor: ₹" + Negotiable.calculateMinimumAcceptablePrice(item1.calculateResaleValue()));
        System.out.println("5. Negotiable default+private method: " + item1.evaluateNegotiation(100.0, item1.calculateResaleValue()));
        System.out.println("6. 2D ShelfMatrix active count = " + shelfMatrix.countActiveListings() + " / MAX_LISTINGS=" + StudyItem.MAX_LISTINGS);
        runMultithreadingDemo();
    }
}
