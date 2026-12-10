
-- =========================================================
-- 005: ENFORCE SHOP CONSISTENCY IN SHOPPING CARTS
-- A cart can only contain menu items from its own shop.
-- =========================================================

BEGIN;

-- Add shop_id to cart items.
ALTER TABLE public.shopping_cart_items
ADD COLUMN shop_id UUID;

-- Populate shop_id from the existing cart records.
UPDATE public.shopping_cart_items sci
SET shop_id = sc.shop_id
FROM public.shopping_carts sc
WHERE sci.cart_id = sc.cart_id;

-- Every cart item must have a shop.
ALTER TABLE public.shopping_cart_items
ALTER COLUMN shop_id SET NOT NULL;

-- Add composite unique constraints to referenced tables.
ALTER TABLE public.shopping_carts
ADD CONSTRAINT unique_cart_id_shop
UNIQUE (cart_id, shop_id);

ALTER TABLE public.menu_items
ADD CONSTRAINT unique_item_id_shop
UNIQUE (item_id, shop_id);

-- Ensure the cart belongs to the specified shop.
ALTER TABLE public.shopping_cart_items
ADD CONSTRAINT fk_cart_item_cart_shop
FOREIGN KEY (cart_id, shop_id)
REFERENCES public.shopping_carts(cart_id, shop_id)
ON DELETE CASCADE;

-- Ensure the menu item belongs to the same shop.
ALTER TABLE public.shopping_cart_items
ADD CONSTRAINT fk_cart_item_menu_shop
FOREIGN KEY (item_id, shop_id)
REFERENCES public.menu_items(item_id, shop_id)
ON DELETE CASCADE;

COMMIT;


