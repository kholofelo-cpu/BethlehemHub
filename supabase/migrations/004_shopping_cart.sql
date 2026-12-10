-- =========================================================
-- 004: SHOPPING CART
-- Supports customer carts associated with individual shops.
-- =========================================================

CREATE TABLE shopping_carts (
    cart_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    customer_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    shop_id UUID NOT NULL
        REFERENCES shops(shop_id) ON DELETE CASCADE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT unique_customer_shop_cart
        UNIQUE (customer_id, shop_id)
);

CREATE TABLE shopping_cart_items (
    cart_item_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    cart_id UUID NOT NULL
        REFERENCES shopping_carts(cart_id) ON DELETE CASCADE,

    item_id UUID NOT NULL
        REFERENCES menu_items(item_id) ON DELETE CASCADE,

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT unique_cart_menu_item
        UNIQUE (cart_id, item_id)
);

CREATE INDEX idx_shopping_carts_customer
    ON shopping_carts(customer_id);

CREATE INDEX idx_shopping_carts_shop
    ON shopping_carts(shop_id);

CREATE INDEX idx_shopping_cart_items_cart
    ON shopping_cart_items(cart_id);