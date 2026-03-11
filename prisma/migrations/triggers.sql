-- Trigger for Invoice Items (Stock Movements)
CREATE OR REPLACE FUNCTION handle_invoice_item_inventory_movement()
RETURNS TRIGGER AS $$
BEGIN
    -- Determine movement type based on invoice type
    -- SALE -> OUT, PURCHASE -> IN
    DECLARE
        v_invoice_type TEXT;
        v_movement_type TEXT;
    BEGIN
        SELECT type INTO v_invoice_type FROM "Invoice" WHERE id = NEW."invoiceId";
        
        IF v_invoice_type = 'SALE' THEN
            v_movement_type := 'OUT';
        ELSE
            v_movement_type := 'IN';
        END IF;

        INSERT INTO "InventoryMovement" (
            id, date, quantity, type, "productId", "warehouseId", "invoiceId", description, "createdAt", "updatedAt"
        ) VALUES (
            'im_' || NEW.id,
            NOW(),
            NEW.quantity,
            v_movement_type::"MovementType",
            NEW."productId",
            'default-warehouse', -- Note: In a real app, this should come from invoice or product
            NEW."invoiceId",
            'Generated from Invoice: ' || NEW."invoiceId",
            NOW(),
            NOW()
        );
    END;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_invoice_item_inventory_movement
AFTER INSERT ON "InvoiceItem"
FOR EACH ROW EXECUTE FUNCTION handle_invoice_item_inventory_movement();


-- Trigger for Invoices (Financial Movements)
CREATE OR REPLACE FUNCTION handle_invoice_financial_movement()
RETURNS TRIGGER AS $$
BEGIN
    -- SALE -> IN (Contact owes us), PURCHASE -> OUT (We owe Contact)
    DECLARE
        v_movement_type TEXT;
    BEGIN
        IF NEW.type = 'SALE' THEN
            v_movement_type := 'IN';
        ELSE
            v_movement_type := 'OUT';
        END IF;

        INSERT INTO "FinancialMovement" (
            id, date, amount, type, "contactId", "accountId", "invoiceId", description, "createdAt", "updatedAt"
        ) VALUES (
            'fm_' || NEW.id,
            NEW.date,
            NEW."grandTotal",
            v_movement_type::"MovementType",
            NEW."contactId",
            'default-account', -- Note: Should be handled based on account selection
            NEW.id,
            'Generated from Invoice: ' || NEW."invoiceNumber",
            NOW(),
            NOW()
        );
    END;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_invoice_financial_movement
AFTER INSERT ON "Invoice"
FOR EACH ROW EXECUTE FUNCTION handle_invoice_financial_movement();
