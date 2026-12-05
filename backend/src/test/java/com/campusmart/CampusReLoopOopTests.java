package com.campusmart;

import com.campusmart.bidding.BiddingConcurrencySimulator;
import com.campusmart.bidding.SharedBiddingBoard;
import com.campusmart.deal.MarketplaceDeal;
import com.campusmart.exception.ItemAlreadySoldException;
import com.campusmart.exception.LowBallOfferException;
import com.campusmart.interfaces.Negotiable;
import com.campusmart.item.*;
import com.campusmart.marketplace.ShelfMatrix;
import com.campusmart.pricing.FairPriceCalculator;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Part 6: Compulsory JUnit 5 Test Suite for Campus ReLoop OOP Requirements.
 */
class CampusReLoopOopTests {

    @Test
    @DisplayName("Test 1: Resale-price calculation across Textbook & ReferenceTextbook (Dynamic Method Dispatch)")
    void testResalePriceCalculationAndDynamicDispatch() {
        // Parent references pointing to different child class instances
        StudyItem standardTextbook = new Textbook("Core Java", 1000.0, ItemCondition.GOOD, "OOP", 2);
        StudyItem referenceBook = new ReferenceTextbook("Effective Java", 1000.0, ItemCondition.GOOD, "OOP", 2, true);

        double textbookResale = standardTextbook.calculateResaleValue();
        double referenceResale = referenceBook.calculateResaleValue();

        // Standard textbook: 1000 * 0.86 * 0.86 * 0.85 = 628.66
        assertEquals(628.66, textbookResale, 0.05);
        // Reference textbook depreciates slower (9%) and keeps higher demand retention
        assertTrue(referenceResale > textbookResale,
                "ReferenceTextbook should retain a higher resale value than standard Textbook");
    }

    @Test
    @DisplayName("Test 2: Semester-wise recursive calculateDepreciation() verification")
    void testRecursiveSemesterDepreciation() {
        double original = 800.0;

        // Base case: 0 semesters -> original price
        assertEquals(800.0, FairPriceCalculator.calculateDepreciation(original, 0, 0.15), 0.001);

        // 1 semester at 15% -> 800 * 0.85 = 680.0
        assertEquals(680.0, FairPriceCalculator.calculateDepreciation(original, 1, 0.15), 0.001);

        // 2 semesters at 15% -> 680 * 0.85 = 578.0
        assertEquals(578.0, FairPriceCalculator.calculateDepreciation(original, 2, 0.15), 0.001);

        // 3 semesters at 15% -> 578 * 0.85 = 491.3
        assertEquals(491.3, FairPriceCalculator.calculateDepreciation(original, 3, 0.15), 0.001);
    }

    @Test
    @DisplayName("Test 3: Enum conversion using ItemCondition.valueOf() and values()")
    void testItemConditionEnumConversion() {
        ItemCondition[] allConditions = ItemCondition.values();
        assertEquals(4, allConditions.length);

        assertEquals(ItemCondition.LIKE_NEW, ItemCondition.valueOf("LIKE_NEW"));
        assertEquals(ItemCondition.GOOD, ItemCondition.valueOf("GOOD"));
        assertEquals(ItemCondition.ANNOTATED, ItemCondition.valueOf("ANNOTATED"));
        assertEquals(ItemCondition.EXAM_READY, ItemCondition.valueOf("EXAM_READY"));

        assertThrows(IllegalArgumentException.class, () -> ItemCondition.valueOf("BROKEN_INVALID"));
    }

    @Test
    @DisplayName("Test 4: LowBallOfferException thrown when offer is below minimum floor")
    void testLowBallOfferException() {
        StudyItem book = new Textbook("Java Programming", 1000.0, ItemCondition.GOOD, "CSE", 1);
        double resale = book.calculateResaleValue(); // 1000 * 0.86 * 0.85 = 731.0
        double minFloor = Negotiable.calculateMinimumAcceptablePrice(resale); // 60% = 438.6

        MarketplaceDeal deal = new MarketplaceDeal(book, "Junior Student");

        LowBallOfferException ex = assertThrows(
                LowBallOfferException.class,
                () -> deal.negotiateOffer(100.0)
        );
        assertEquals(100.0, ex.getOfferedAmount(), 0.01);
        assertEquals(minFloor, ex.getMinimumAllowedAmount(), 0.01);

        // Valid offer above floor should succeed without throwing
        assertDoesNotThrow(() -> {
            double accepted = deal.negotiateOffer(minFloor + 50.0);
            assertEquals(minFloor + 50.0, accepted, 0.01);
        });
    }

    @Test
    @DisplayName("Test 5: ItemAlreadySoldException thrown when purchasing an already-sold item")
    void testItemAlreadySoldException() throws ItemAlreadySoldException {
        StudyItem labKit = new LabKit("Arduino Uno Kit", 2000.0, ItemCondition.LIKE_NEW, "IoT", 1, true);
        labKit.setItemId(77L);

        MarketplaceDeal firstDeal = new MarketplaceDeal(labKit, "Buyer One");
        MarketplaceDeal.DealReceipt receipt = firstDeal.completePurchase();
        assertEquals("PURCHASE_CONFIRMED", receipt.status());
        assertTrue(labKit.getSold());

        MarketplaceDeal secondDeal = new MarketplaceDeal(labKit, "Buyer Two");
        ItemAlreadySoldException ex = assertThrows(
                ItemAlreadySoldException.class,
                secondDeal::completePurchase
        );
        assertEquals(77L, ex.getItemId());
    }

    @Test
    @DisplayName("Test 6: String split() parsing (JAVA|GOOD|250) and String.format() details")
    void testPipeStringParsingAndFormatting() {
        ItemListingParser parser = new ItemListingParser();
        ItemListingParser.ParsedItemData parsed = parser.parsePipeFormat("JAVA|GOOD|250");

        assertEquals("JAVA", parsed.itemName());
        assertEquals(ItemCondition.GOOD, parsed.condition());
        assertEquals(250.0, parsed.price(), 0.001);
        assertTrue(parsed.formattedDetails().contains("Item: JAVA"));
        assertTrue(parsed.formattedDetails().contains("Condition: GOOD"));
        assertTrue(parsed.formattedDetails().contains("250.00"));

        assertThrows(IllegalArgumentException.class, () -> parser.parsePipeFormat("INVALID_LINE"));
        assertThrows(IllegalArgumentException.class, () -> parser.parsePipeFormat("JAVA|UNKNOWN|250"));
        assertThrows(IllegalArgumentException.class, () -> parser.parsePipeFormat("JAVA|GOOD|-50"));
    }

    @Test
    @DisplayName("Test 7: 2D ShelfMatrix, Inner Class ConditionReport, and Negotiable default/private methods")
    void testShelfMatrixAndInnerClassAndNegotiable() {
        ShelfMatrix matrix = new ShelfMatrix();
        StudyItem item = new Textbook(501L, "OOP in Java", 750.0, ItemCondition.ANNOTATED, "OOP", 1, "Author", "2nd");
        int[] coord = matrix.placeOnShelf(item);

        assertEquals(0, coord[0]); // Row 0 = Textbooks
        assertEquals(0, coord[1]); // Shelf 0
        assertSame(item, matrix.getSlot(0, 0));
        assertTrue(item.getConditionReport().formatConditionDetails().contains("Handwritten Notes: Yes"));

        // Negotiable default method invoking private helper
        String rejectedMsg = item.evaluateNegotiation(50.0, item.calculateResaleValue());
        assertTrue(rejectedMsg.startsWith("Offer rejected:"));
    }

    @Test
    @DisplayName("Test 8: Multithreaded Bidding Synchronization (Buyer1, Buyer2, Seller wait/notify/join)")
    void testMultithreadedBiddingCoordinator() {
        BiddingConcurrencySimulator simulator = new BiddingConcurrencySimulator();
        SharedBiddingBoard.SimulationResult result = simulator.runSimulation(
                "JAVA PROGRAMMING", 200.0, "Buyer 1", 280.0, "Buyer 2", 340.0
        );

        assertEquals(340.0, result.winningBid(), 0.01);
        assertEquals("Buyer 2", result.winningBidder());
        String fullTrace = String.join("\n", result.threadLogs());
        assertTrue(fullTrace.contains("BOOK: JAVA PROGRAMMING"));
        assertTrue(fullTrace.contains("Buyer 1: Bid submitted"));
        assertTrue(fullTrace.contains("Buyer 2: Waiting for listing update."));
        assertTrue(fullTrace.contains("Seller: Listing updated"));
        assertTrue(fullTrace.contains("Buyer 2: Notified."));
        assertTrue(fullTrace.contains("Bidding completed."));
    }
}
