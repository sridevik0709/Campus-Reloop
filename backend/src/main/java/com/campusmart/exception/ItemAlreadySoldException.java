package com.campusmart.exception;

/**
 * Module 4: Custom checked exception thrown when a student attempts to
 * purchase or bid on an academic resource that has already been sold.
 */
public class ItemAlreadySoldException extends Exception {

    private final Long itemId;
    private final String itemName;

    public ItemAlreadySoldException(String message) {
        super(message);
        this.itemId = null;
        this.itemName = null;
    }

    public ItemAlreadySoldException(Long itemId, String itemName) {
        super(String.format("Item '%s' (ID: %d) has already been sold and is no longer available.", itemName, itemId));
        this.itemId = itemId;
        this.itemName = itemName;
    }

    public Long getItemId() {
        return itemId;
    }

    public String getItemName() {
        return itemName;
    }
}
