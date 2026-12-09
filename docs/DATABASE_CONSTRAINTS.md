# BethlehemHub – Database Constraints and Data Integrity

## 1. Overview

BethlehemHub uses PostgreSQL through Supabase.

The database enforces relationships, uniqueness rules and validation constraints to protect data integrity across the community, food ordering and salon booking features.

The implementation is defined in:

`supabase/migrations/001_initial_schema.sql`

## 2. Foreign Key Relationships

The following relationships are enforced using foreign keys.

| Table | Column | References |
|---|---|---|
| shops | owner_id | users.id |
| menu_items | shop_id | shops.shop_id |
| services | shop_id | shops.shop_id |
| food_orders | customer_id | users.id |
| food_orders | shop_id | shops.shop_id |
| food_orders | driver_id | users.id |
| order_items | order_id | food_orders.order_id |
| order_items | item_id | menu_items.item_id |
| bookings | customer_id | users.id |
| bookings | shop_id | shops.shop_id |
| bookings | service_id | services.service_id |
| bookings | stylist_id | users.id |
| payments | order_id | food_orders.order_id |
| payments | booking_id | bookings.booking_id |
| payments | customer_id | users.id |
| payments | verified_by | users.id |
| notifications | user_id | users.id |

These relationships prevent records from referencing nonexistent parent records.

## 3. Unique Constraints and Duplicate Booking Prevention

The database uses unique constraints and indexes to prevent duplicate records.

### Active booking prevention

The `unique_active_shop_booking_slot` unique partial index prevents multiple active bookings for the same shop, date and time slot.

The following statuses release a booking slot:

- CANCELLED
- REJECTED
- COMPLETED

This allows a customer to book a previously cancelled or rejected slot again.

## 4. Validation Rules

The database includes the following validation rules:

### Shops
- Shop type must be FOOD or SALON.
- Rating must be between 0 and 5.

### Menu items and services
- Prices cannot be negative.
- Service duration must be greater than zero.

### Food orders
- Order subtotal and total cannot be negative.
- Delivery fee must be R30 for delivery.
- Pickup delivery fee must be R0.
- Total must equal subtotal plus delivery fee.
- Order status and payment method must use permitted values.

### Order items
- Quantity must be greater than zero.
- Price at the time of purchase cannot be negative.
- Every order item must reference an existing food order and menu item.

### Bookings
- Service location must be SALON or HOME.
- Salon bookings have a travel fee of R0.
- Home bookings have a travel fee of R30.
- Booking status and payment method must use permitted values.

### Payments
- Payment amount cannot be negative.
- A payment must reference exactly one food order or salon booking.
- Payment method and payment status must use permitted values.

### Notifications
- Every notification must belong to an existing user.
- Notification channel must be PHONE or EMAIL.

## 5. Indexes

Indexes are used to improve database query performance.

The migration includes indexes for:

- Shop owners and shop status.
- Menu items belonging to shops.
- Services belonging to shops.
- Customer food orders.
- Shop order status.
- Assigned delivery drivers.
- Order items.
- Customer bookings.
- Shop booking dates.
- Assigned stylists.
- Customer payments.
- User notifications.

The active booking unique index also enforces duplicate booking prevention.

## 6. Verification

The database was created successfully in Supabase.

Verification performed:

- Confirmed all 16 expected tables exist.
- Confirmed foreign key relationships are present.
- Confirmed the existing users table is reused.
- Confirmed the original community tables remain intact.

Additional constraint behaviour tests should be performed to verify duplicate booking prevention and invalid foreign key rejection.

## 7. Migration

Migration file:

`supabase/migrations/001_initial_schema.sql`

The migration creates the eight food ordering and salon booking tables while preserving the existing community tables and user authentication structure.