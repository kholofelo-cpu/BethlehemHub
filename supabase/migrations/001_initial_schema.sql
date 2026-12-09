
-- =========================================================
-- BETHLEHEM HUB
-- Migration: 001_initial_schema.sql
-- Combined Community, Food Ordering and Salon Platform
-- PostgreSQL / Supabase
-- =========================================================

-- IMPORTANT:
-- Existing community tables are preserved:
-- users, businesses, events, jobs, churches, schools,
-- news and ads.
--
-- Existing users table is reused.
-- Its primary key is users.id (UUID).
-- Existing authentication columns are not modified.

-- =========================================================
-- 1. SHOPS
-- Food shops and hair/nail salons.
-- =========================================================

CREATE TABLE shops (
    shop_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    owner_id UUID NOT NULL REFERENCES users(id),

    shop_name TEXT NOT NULL,

    shop_type TEXT NOT NULL
        CHECK (shop_type IN ('FOOD', 'SALON')),

    location TEXT NOT NULL DEFAULT 'Bethlehem',
    address TEXT NOT NULL,
    phone TEXT,
    opening_hours TEXT,

    rating NUMERIC(2,1)
        CHECK (rating >= 0 AND rating <= 5),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- 2. MENU ITEMS
-- Food products belonging to food shops.
-- =========================================================

CREATE TABLE menu_items (
    item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    shop_id UUID NOT NULL REFERENCES shops(shop_id),

    name TEXT NOT NULL,
    description TEXT,

    price NUMERIC(10,2) NOT NULL
        CHECK (price >= 0),

    image_url TEXT,

    is_available BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- 3. SERVICES
-- Hair and nail services belonging to salon shops.
-- =========================================================

CREATE TABLE services (
    service_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    shop_id UUID NOT NULL REFERENCES shops(shop_id),

    name TEXT NOT NULL,
    category TEXT NOT NULL,

    price NUMERIC(10,2) NOT NULL
        CHECK (price >= 0),

    duration_minutes INTEGER NOT NULL
        CHECK (duration_minutes > 0),

    is_available BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- 4. FOOD ORDERS
-- Customer food orders and delivery information.
-- =========================================================

CREATE TABLE food_orders (
    order_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL REFERENCES users(id),
    shop_id UUID NOT NULL REFERENCES shops(shop_id),
    driver_id UUID REFERENCES users(id),

    status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (
            status IN (
                'PENDING',
                'ACCEPTED',
                'PREPARING',
                'READY',
                'ON_THE_WAY',
                'DELIVERED',
                'CANCELLED'
            )
        ),

    delivery_type TEXT NOT NULL
        CHECK (delivery_type IN ('DELIVERY', 'PICKUP')),

    delivery_fee NUMERIC(10,2) NOT NULL
        CHECK (delivery_fee >= 0),

    subtotal NUMERIC(10,2) NOT NULL
        CHECK (subtotal >= 0),

    total NUMERIC(10,2) NOT NULL
        CHECK (total >= 0),

    delivery_address TEXT,

    payment_method TEXT NOT NULL
        CHECK (payment_method IN ('CASH', 'CARD', 'EFT')),

    payment_status TEXT NOT NULL DEFAULT 'UNPAID'
        CHECK (
            payment_status IN (
                'UNPAID',
                'PAID',
                'AWAITING_VERIFICATION'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_order_total
        CHECK (total = subtotal + delivery_fee),

    CONSTRAINT valid_delivery_fee
        CHECK (
            (delivery_type = 'DELIVERY' AND delivery_fee = 30)
            OR
            (delivery_type = 'PICKUP' AND delivery_fee = 0)
        ),

    CONSTRAINT valid_delivery_address
        CHECK (
            (delivery_type = 'DELIVERY' AND delivery_address IS NOT NULL)
            OR
            delivery_type = 'PICKUP'
        )
);

-- =========================================================
-- 5. ORDER ITEMS
-- Individual food items included in an order.
-- =========================================================

CREATE TABLE order_items (
    order_item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES food_orders(order_id)
        ON DELETE CASCADE,

    item_id UUID NOT NULL REFERENCES menu_items(item_id),

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    price_at_time NUMERIC(10,2) NOT NULL
        CHECK (price_at_time >= 0)
);

-- =========================================================
-- 6. BOOKINGS
-- Hair and nail service appointments.
-- =========================================================

CREATE TABLE bookings (
    booking_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL REFERENCES users(id),

    shop_id UUID NOT NULL REFERENCES shops(shop_id),

    service_id UUID NOT NULL REFERENCES services(service_id),

    stylist_id UUID REFERENCES users(id),

    booking_date DATE NOT NULL,

    time_slot TEXT NOT NULL,

    service_location TEXT NOT NULL
        CHECK (service_location IN ('SALON', 'HOME')),

    travel_fee NUMERIC(10,2) NOT NULL DEFAULT 0
        CHECK (travel_fee >= 0),

    total NUMERIC(10,2) NOT NULL
        CHECK (total >= 0),

    status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (
            status IN (
                'PENDING',
                'ACCEPTED',
                'CONFIRMED',
                'STARTED',
                'COMPLETED',
                'REJECTED',
                'CANCELLED'
            )
        ),

    payment_method TEXT NOT NULL
        CHECK (payment_method IN ('CASH', 'CARD', 'EFT')),

    payment_status TEXT NOT NULL DEFAULT 'UNPAID'
        CHECK (
            payment_status IN (
                'UNPAID',
                'PAID',
                'AWAITING_VERIFICATION'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT valid_booking_travel_fee
        CHECK (
            (service_location = 'SALON' AND travel_fee = 0)
            OR
            (service_location = 'HOME' AND travel_fee = 30)
        )
);

-- Active bookings cannot share the same shop/date/time.
-- Cancelled, rejected and completed bookings release slots.

CREATE UNIQUE INDEX unique_active_shop_booking_slot
    ON bookings(shop_id, booking_date, time_slot)
    WHERE status NOT IN ('CANCELLED', 'REJECTED', 'COMPLETED');

-- =========================================================
-- 7. PAYMENTS
-- Each payment belongs to either an order or a booking.
-- =========================================================

CREATE TABLE payments (
    payment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID UNIQUE
        REFERENCES food_orders(order_id),

    booking_id UUID UNIQUE
        REFERENCES bookings(booking_id),

    customer_id UUID NOT NULL REFERENCES users(id),

    method TEXT NOT NULL
        CHECK (method IN ('CASH', 'CARD', 'EFT')),

    amount NUMERIC(10,2) NOT NULL
        CHECK (amount >= 0),

    status TEXT NOT NULL DEFAULT 'UNPAID'
        CHECK (
            status IN (
                'UNPAID',
                'PAID',
                'AWAITING_VERIFICATION'
            )
        ),

    proof_url TEXT,
    reference TEXT,

    verified_by UUID REFERENCES users(id),
    verified_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT payment_must_have_one_parent
        CHECK (
            (order_id IS NOT NULL AND booking_id IS NULL)
            OR
            (order_id IS NULL AND booking_id IS NOT NULL)
        )
);

-- =========================================================
-- 8. NOTIFICATIONS
-- Notifications sent to existing platform users.
-- =========================================================

CREATE TABLE notifications (
    notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id)
        ON DELETE CASCADE,

    title TEXT NOT NULL,
    message TEXT NOT NULL,

    channel TEXT NOT NULL
        CHECK (channel IN ('PHONE', 'EMAIL')),

    is_read BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- INDEXES
-- Improve common lookups and relationships.
-- =========================================================

CREATE INDEX idx_shops_owner_id
    ON shops(owner_id);

CREATE INDEX idx_shops_type_active
    ON shops(shop_type, is_active);

CREATE INDEX idx_menu_items_shop_id
    ON menu_items(shop_id);

CREATE INDEX idx_services_shop_id
    ON services(shop_id);

CREATE INDEX idx_food_orders_customer_id
    ON food_orders(customer_id);

CREATE INDEX idx_food_orders_shop_status
    ON food_orders(shop_id, status);

CREATE INDEX idx_food_orders_driver_id
    ON food_orders(driver_id);

CREATE INDEX idx_order_items_order_id
    ON order_items(order_id);

CREATE INDEX idx_bookings_customer_id
    ON bookings(customer_id);

CREATE INDEX idx_bookings_shop_date
    ON bookings(shop_id, booking_date);

CREATE INDEX idx_bookings_stylist_id
    ON bookings(stylist_id);

CREATE INDEX idx_payments_customer_id
    ON payments(customer_id);

CREATE INDEX idx_notifications_user_id
    ON notifications(user_id);

-- =========================================================
-- END OF BETHLEHEM HUB INITIAL SCHEMA
-- =========================================================
