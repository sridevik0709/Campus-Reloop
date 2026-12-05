package com.campusmart.marketplace;

import com.campusmart.item.StudyItem;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Module 1 & 2: Two-Dimensional Array implementation:
 * Listings[category][shelf]
 *
 * Row 0: Textbooks
 * Row 1: Reference Books
 * Row 2: Laboratory Kits
 * Row 3: Stationery / Engineering Store
 *
 * Capacity = 4 * 25 = 100 = StudyItem.MAX_LISTINGS.
 */
@Component
public class ShelfMatrix {

    public static final int CATEGORY_TEXTBOOKS = 0;
    public static final int CATEGORY_REFERENCE_BOOKS = 1;
    public static final int CATEGORY_LAB_KITS = 2;
    public static final int CATEGORY_STATIONERY = 3;

    public static final int CATEGORY_COUNT = 4;
    public static final int SHELVES_PER_CATEGORY = StudyItem.MAX_LISTINGS / CATEGORY_COUNT; // 25 shelves each

    private static final String[] CATEGORY_NAMES = {
            "Textbooks (Digital Library)",
            "Reference Books (Digital Library)",
            "Laboratory Kits (Lab Zone)",
            "Stationery & Tools (Engineering Store)"
    };

    // Module 2: Compulsory 2D array Listings[category][shelf]
    private final StudyItem[][] listings = new StudyItem[CATEGORY_COUNT][SHELVES_PER_CATEGORY];

    /**
     * Places a StudyItem into the first empty shelf slot in its category row.
     * Returns the assigned [row, col] coordinate, or [-1, -1] if full.
     */
    public synchronized int[] placeOnShelf(StudyItem item) {
        if (item == null) {
            return new int[]{-1, -1};
        }
        if (countActiveListings() >= StudyItem.MAX_LISTINGS) {
            throw new IllegalStateException("Cannot add listing: MAX_LISTINGS (" + StudyItem.MAX_LISTINGS + ") reached.");
        }

        int row = Math.max(0, Math.min(CATEGORY_COUNT - 1, item.getShelfCategoryRow()));

        // Avoid duplicate placement of the same itemId
        if (item.getItemId() != null) {
            for (int c = 0; c < SHELVES_PER_CATEGORY; c++) {
                StudyItem existing = listings[row][c];
                if (existing != null && item.getItemId().equals(existing.getItemId())) {
                    listings[row][c] = item;
                    return new int[]{row, c};
                }
            }
        }

        for (int col = 0; col < SHELVES_PER_CATEGORY; col++) {
            if (listings[row][col] == null) {
                listings[row][col] = item;
                StudyItem.syncTotalItemsListed(countActiveListings());
                return new int[]{row, col};
            }
        }
        return new int[]{-1, -1};
    }

    /**
     * Places an item at an explicit [row][col] if valid, falling back to first free shelf.
     */
    public synchronized int[] placeAtCoordinate(StudyItem item, Integer row, Integer col) {
        if (row != null && col != null
                && row >= 0 && row < CATEGORY_COUNT
                && col >= 0 && col < SHELVES_PER_CATEGORY
                && listings[row][col] == null) {
            listings[row][col] = item;
            StudyItem.syncTotalItemsListed(countActiveListings());
            return new int[]{row, col};
        }
        return placeOnShelf(item);
    }

    /**
     * Removes an item from the 2D array by itemId and decrements static counter.
     */
    public synchronized boolean removeFromShelf(Long itemId) {
        if (itemId == null) {
            return false;
        }
        for (int row = 0; row < CATEGORY_COUNT; row++) {
            for (int col = 0; col < SHELVES_PER_CATEGORY; col++) {
                StudyItem current = listings[row][col];
                if (current != null && itemId.equals(current.getItemId())) {
                    listings[row][col] = null;
                    StudyItem.syncTotalItemsListed(countActiveListings());
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Rebuilds the entire 2D shelf matrix cleanly from persisted database items.
     */
    public synchronized void rebuildFromItems(List<StudyItem> items) {
        for (int row = 0; row < CATEGORY_COUNT; row++) {
            for (int col = 0; col < SHELVES_PER_CATEGORY; col++) {
                listings[row][col] = null;
            }
        }
        if (items != null) {
            for (StudyItem item : items) {
                if (countActiveListings() < StudyItem.MAX_LISTINGS) {
                    placeOnShelf(item);
                }
            }
        }
        StudyItem.syncTotalItemsListed(countActiveListings());
    }

    public synchronized StudyItem getSlot(int category, int shelf) {
        if (category < 0 || category >= CATEGORY_COUNT || shelf < 0 || shelf >= SHELVES_PER_CATEGORY) {
            throw new IndexOutOfBoundsException("Invalid shelf coordinate [" + category + "][" + shelf + "]");
        }
        return listings[category][shelf];
    }

    public synchronized int countActiveListings() {
        int count = 0;
        for (int row = 0; row < CATEGORY_COUNT; row++) {
            for (int col = 0; col < SHELVES_PER_CATEGORY; col++) {
                if (listings[row][col] != null) {
                    count++;
                }
            }
        }
        return count;
    }

    public synchronized List<ShelfCategoryRow> snapshotMatrix() {
        List<ShelfCategoryRow> rows = new ArrayList<>();
        for (int row = 0; row < CATEGORY_COUNT; row++) {
            List<ShelfSlot> slots = new ArrayList<>();
            for (int col = 0; col < SHELVES_PER_CATEGORY; col++) {
                StudyItem item = listings[row][col];
                if (item != null) {
                    slots.add(new ShelfSlot(
                            row,
                            col,
                            item.getItemId(),
                            item.getItemName(),
                            item.getSubject(),
                            item.getCondition().name(),
                            item.calculateResaleValue(),
                            Boolean.TRUE.equals(item.getSold())
                    ));
                }
            }
            rows.add(new ShelfCategoryRow(row, CATEGORY_NAMES[row], SHELVES_PER_CATEGORY, slots));
        }
        return rows;
    }

    public static String getCategoryName(int row) {
        if (row < 0 || row >= CATEGORY_COUNT) {
            return "Unknown Category";
        }
        return CATEGORY_NAMES[row];
    }

    public record ShelfSlot(
            int row,
            int shelf,
            Long itemId,
            String itemName,
            String subject,
            String condition,
            double resaleValue,
            boolean sold
    ) {}

    public record ShelfCategoryRow(
            int categoryRow,
            String categoryLabel,
            int totalShelves,
            List<ShelfSlot> occupiedSlots
    ) {}
}
