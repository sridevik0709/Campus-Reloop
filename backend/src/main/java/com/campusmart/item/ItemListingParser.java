package com.campusmart.item;

/**
 * Module 5: Enum, Wrapper Classes (Integer, Double, Boolean),
 * String Parsing (split), and String Formatting (String.format).
 */
public class ItemListingParser {

    /**
     * Parses a pipe-delimited string such as "JAVA|GOOD|250" into strongly typed fields.
     * Validates blank strings, wrong token counts, invalid enum names, and non-positive prices.
     */
    public ParsedItemData parsePipeFormat(String rawInput) {
        if (rawInput == null || rawInput.isBlank()) {
            throw new IllegalArgumentException("Input string cannot be empty. Expected format: NAME|CONDITION|PRICE");
        }

        String[] parts = rawInput.split("\\|", -1);
        if (parts.length != 3) {
            throw new IllegalArgumentException(
                    "Invalid format '" + rawInput + "'. Expected 3 fields separated by '|', e.g. JAVA|GOOD|250"
            );
        }

        String itemName = parts[0].trim();
        if (itemName.isEmpty()) {
            throw new IllegalArgumentException("Item name cannot be blank in '" + rawInput + "'.");
        }

        String conditionToken = parts[1].trim().toUpperCase();
        ItemCondition condition;
        try {
            condition = ItemCondition.valueOf(conditionToken);
        } catch (IllegalArgumentException ex) {
            throw new IllegalArgumentException(
                    "Invalid condition '" + parts[1].trim() + "'. Valid values: " + ItemCondition.listAllConditions(),
                    ex
            );
        }

        String priceToken = parts[2].trim();
        Double boxedPrice;
        try {
            boxedPrice = Double.valueOf(priceToken);
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("Invalid numeric price '" + priceToken + "' in '" + rawInput + "'.", ex);
        }

        // Wrapper unboxing for validation
        double primitivePrice = boxedPrice;
        if (Double.isNaN(primitivePrice) || Double.isInfinite(primitivePrice) || primitivePrice <= 0) {
            throw new IllegalArgumentException("Price must be a positive number greater than 0.");
        }

        Integer defaultSemesters = Integer.valueOf(1); // Wrapper Integer demonstration
        Boolean negotiableFlag = Boolean.TRUE;         // Wrapper Boolean demonstration

        String formattedSummary = formatItemDetails(itemName, condition, boxedPrice);

        return new ParsedItemData(
                itemName,
                condition,
                boxedPrice,
                defaultSemesters,
                negotiableFlag,
                formattedSummary
        );
    }

    /**
     * Module 5: Uses String.format() to generate standardized formatted item details.
     */
    public static String formatItemDetails(String itemName, ItemCondition condition, double price) {
        String safeName = itemName == null ? "UNKNOWN" : itemName.trim().toUpperCase();
        String safeCondition = condition != null ? condition.name() : ItemCondition.GOOD.name();
        return String.format("Item: %s%nCondition: %s%nPrice: ₹%.2f", safeName, safeCondition, price);
    }

    public record ParsedItemData(
            String itemName,
            ItemCondition condition,
            Double price,
            Integer semestersUsed,
            Boolean negotiable,
            String formattedDetails
    ) {}
}
