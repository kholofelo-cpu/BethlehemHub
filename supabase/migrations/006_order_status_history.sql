
-- =========================================================
-- 6. FOOD ORDER STATUS HISTORY
-- Records every status transition made to a food order.
-- =========================================================

CREATE TABLE order_status_history (
    history_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    order_id UUID NOT NULL
        REFERENCES food_orders(order_id)
        ON DELETE CASCADE,

    previous_status TEXT
        CHECK (
            previous_status IS NULL
            OR previous_status IN (
                'PENDING',
                'ACCEPTED',
                'PREPARING',
                'READY',
                'ON_THE_WAY',
                'DELIVERED',
                'CANCELLED'
            )
        ),

    new_status TEXT NOT NULL
        CHECK (
            new_status IN (
                'PENDING',
                'ACCEPTED',
                'PREPARING',
                'READY',
                'ON_THE_WAY',
                'DELIVERED',
                'CANCELLED'
            )
        ),

    changed_by UUID NOT NULL REFERENCES users(id),

    changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_order_status_history_order
    ON order_status_history(order_id, changed_at DESC);

CREATE INDEX idx_order_status_history_changed_by
    ON order_status_history(changed_by);
