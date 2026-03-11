
export interface InventoryMovementLike {
    type: string;
    quantity: number | string | any; // Handling serialized Decimal
}

/**
 * Calculates the current stock from a list of inventory movements.
 * IN and ADJUSTMENT_IN are positive.
 * OUT and ADJUSTMENT_OUT are negative.
 */
export function calculateStock(movements: InventoryMovementLike[]): number {
    return movements.reduce((acc, mov) => {
        const qty = Number(mov.quantity);
        if (isNaN(qty)) return acc;

        if (mov.type === "IN" || mov.type === "ADJUSTMENT_IN" || mov.type === "OPENING" || mov.type === "TRANSFER_IN") {
            return acc + qty;
        } else if (mov.type === "OUT" || mov.type === "ADJUSTMENT_OUT" || mov.type === "TRANSFER_OUT") {
            return acc - qty;
        }

        return acc;
    }, 0);
}
