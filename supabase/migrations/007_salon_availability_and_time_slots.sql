
-- =========================================================
-- M07: SALON AVAILABILITY AND WORKING HOURS
-- =========================================================

CREATE TABLE salon_working_hours (
    working_hours_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    shop_id UUID NOT NULL
        REFERENCES shops(shop_id)
        ON DELETE CASCADE,

    day_of_week SMALLINT NOT NULL
        CHECK (day_of_week BETWEEN 1 AND 7),

    is_working_day BOOLEAN NOT NULL DEFAULT TRUE,

    opening_time TIME,
    closing_time TIME,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT unique_salon_working_day
        UNIQUE (shop_id, day_of_week),

    CONSTRAINT valid_salon_working_hours
        CHECK (
            (
                is_working_day = TRUE
                AND opening_time IS NOT NULL
                AND closing_time IS NOT NULL
                AND opening_time < closing_time
            )
            OR
            (
                is_working_day = FALSE
                AND opening_time IS NULL
                AND closing_time IS NULL
            )
        )
);

-- Only salon shops can have salon working hours.
CREATE OR REPLACE FUNCTION validate_salon_working_hours_shop()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM shops
        WHERE shop_id = NEW.shop_id
          AND shop_type = 'SALON'
    ) THEN
        RAISE EXCEPTION 'Working hours can only be configured for salon shops.';
    END IF;

    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_salon_working_hours_shop
BEFORE INSERT OR UPDATE ON salon_working_hours
FOR EACH ROW
EXECUTE FUNCTION validate_salon_working_hours_shop();

-- Supports efficient date-based booking availability checks.
CREATE INDEX idx_bookings_shop_date_status
    ON bookings(shop_id, booking_date, status);

CREATE INDEX idx_bookings_service
    ON bookings(service_id);
