# Bethlehem Hub API Documentation

## 1. Overview

Bethlehem Hub provides a REST API built with Node.js, Express, TypeScript and PostgreSQL (Supabase).

**Base URL:** `http://localhost:5000`

## 2. Environment Configuration

Configure the following variables in `backend/.env`:

- `DATABASE_URL` – Supabase PostgreSQL connection string.
- `JWT_SECRET` – Secret used to sign authentication tokens.
- `PORT` – Backend server port (default: 5000).

Never commit the `.env` file or expose its secrets.

## 3. Authentication

Authentication uses JSON Web Tokens (JWT).

### Register

`POST /api/auth/register`

Request body:

```json
{
  "name": "Example User",
  "email": "user@example.com",
  "password": "Password123",
  "phone": "0123456789",
  "address": "Bethlehem",
  "notification_preference": "Email"
}
```

### Login

`POST /api/auth/login`

Request body:

```json
{
  "email": "user@example.com",
  "password": "Password123"
}
```

Successful authentication returns a user object and token.

Protected endpoints require authentication through the configured JWT cookie or:

`Authorization: Bearer YOUR_TOKEN`

### User Roles

Bethlehem Hub supports the following roles:

- `Admin`
- `Customer`
- `Food Owner`
- `Salon Owner`
- `Driver`
- `Stylist`

Role-based access control restricts protected operations according to the authenticated user's role.

## 4. API Endpoints

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| GET | `/` | API health response | No |
| POST | `/api/auth/register` | Register a user | No |
| POST | `/api/auth/login` | Log in | No |
| GET | `/api/profile` | Retrieve authenticated user's profile | Yes |
| PUT | `/api/profile` | Update personal details and notification preferences | Yes |
| GET | `/api/driver/orders` | Retrieve deliveries assigned to the authenticated driver | Driver |
| GET | `/api/driver/orders/:order_id` | Retrieve details of a specific delivery assigned to the authenticated driver | Driver |
| GET | `/api/businesses` | List businesses | No |
| POST | `/api/businesses` | Create a business | Admin |
| GET | `/api/shops/public` | List active Food and Hair Salon + Nails businesses | No |
| GET | `/api/shops/:shop_id` | Get active shop details, available menu items or services | No |
| GET | `/api/shops` | List shops managed by the authenticated user or all shops for Admin | Admin, Food Owner, Salon Owner |
| POST | `/api/shops` | Register a Food or Hair Salon + Nails business | Food Owner, Salon Owner |
| PUT | `/api/shops/:shop_id` | Update an owned shop | Food Owner, Salon Owner |
| PATCH | `/api/shops/:shop_id/status` | Activate or deactivate a shop | Admin |
| GET | `/api/shops/:shop_id/menu-items` | Retrieve all menu items for an owned Food shop, including unavailable items | Food Owner |
| POST | `/api/shops/:shop_id/menu-items` | Add a menu item to an owned Food shop | Food Owner |
| PUT | `/api/shops/:shop_id/menu-items/:item_id` | Update a menu item's details | Food Owner |
| PATCH | `/api/shops/:shop_id/menu-items/:item_id/availability` | Update a menu item's availability | Food Owner |
| GET | `/api/events` | List events | No |
| POST | `/api/events` | Create an event | Admin |
| GET | `/api/jobs` | List jobs | No |
| POST | `/api/jobs` | Create a job | Admin |
| GET | `/api/properties` | List properties | No |
| POST | `/api/properties` | Create a property | Admin |
| GET | `/api/news` | List news | No |
| POST | `/api/news` | Create news | Admin |
| GET | `/api/churches` | List churches | No |
| GET | `/api/schools` | List schools | No |
| GET | `/api/ads` | List active advertisements | No |

## 5. Driver Delivery Management

Driver delivery endpoints require authentication and the `Driver` role.

Drivers can view deliveries assigned to their own accounts. They cannot access deliveries assigned to other drivers.

### Get Assigned Deliveries

`GET /api/driver/orders`

Returns delivery orders assigned to the currently authenticated driver.

The response includes:

- Order information and delivery status.
- Customer information.
- Shop information and shop address.
- Delivery address.
- Order items and quantities.
- Payment information.
- Order totals and dates.

Only orders assigned to the authenticated driver with delivery type `DELIVERY` are returned.

If the driver has no assigned deliveries, the endpoint returns a successful response with an empty list.

### Get Delivery Details

`GET /api/driver/orders/:order_id`

Returns detailed information about a specific delivery assigned to the authenticated driver.

The response includes:

- Order ID and current delivery status.
- Customer name and contact information.
- Shop name and address.
- Customer delivery address.
- Order date.
- Delivery type.
- Payment method and payment details.
- Ordered items, quantities and prices.
- Order subtotal and total.

**Access restrictions:**

- The authenticated user must have the `Driver` role.
- The requested order must be assigned to the authenticated driver.
- Orders assigned to other drivers cannot be accessed.
- Orders that are not assigned to the authenticated driver return `404 Not Found`.
- Invalid order IDs return `400 Bad Request`.

Drivers have read-only access to delivery information. Food Owners manage order status updates.

### Driver API Responses

| Status | Meaning |
|---|---|
| 200 | Assigned deliveries or delivery details retrieved successfully |
| 400 | Invalid order ID |
| 401 | Authentication required |
| 403 | Insufficient permissions or incorrect user role |
| 404 | Delivery not found or not assigned to the authenticated driver |
| 500 | Unexpected server error |

## 6. User Profile Management

All profile endpoints require an authenticated user.

### Get Profile

`GET /api/profile`

Returns the profile belonging to the currently authenticated user.

Successful response:

```json
{
  "success": true,
  "user": {
    "id": "user-uuid",
    "name": "Example User",
    "email": "user@example.com",
    "role": "Customer",
    "phone": "0123456789",
    "address": "Bethlehem",
    "notification_preference": "Email",
    "created_at": "2026-12-09T10:00:00.000Z"
  }
}
```

### Update Profile

`PUT /api/profile`

Updates permitted personal information and notification preferences.

Request body:

```json
{
  "name": "Updated User",
  "phone": "0123456789",
  "address": "Bethlehem",
  "notification_preference": "Both"
}
```

Permitted fields:

- `name` – User's full name (required).
- `phone` – Contact phone number.
- `address` – User's address.
- `notification_preference` – Preferred notification method.

Supported notification preferences:

- `Phone`
- `Email`
- `Both`

Email address and account role are read-only and cannot be changed through this endpoint.

Successful response:

```json
{
  "success": true,
  "message": "Profile updated successfully.",
  "user": {
    "id": "user-uuid",
    "name": "Updated User",
    "email": "user@example.com",
    "role": "Customer",
    "phone": "0123456789",
    "address": "Bethlehem",
    "notification_preference": "Both",
    "created_at": "2026-12-09T10:00:00.000Z"
  }
}
```

Possible responses:

| Status | Meaning |
|---|---|
| 200 | Profile retrieved or updated successfully |
| 400 | Invalid profile information |
| 401 | Authentication required |
| 404 | User profile not found |

## 7. Shop Registration and Management

Shop management supports two business categories:

| Display category | API/database value | Business type |
|---|---|---|
| Food | `FOOD` | Food businesses |
| Hair Salon + Nails | `SALON` | Hair salons and nail businesses |

The category names displayed in the BethlehemHub interface are customer-friendly labels. The API and database retain the `FOOD` and `SALON` values.

Food Owners can register and manage Food businesses. Salon Owners can register and manage Hair Salon + Nails businesses. Administrators can view all registered shops and control their active status.

The shop management API uses the `/api/shops` route. It is separate from the general `/api/businesses` directory.

### Public Shop Listing

`GET /api/shops/public`

No authentication is required.

Returns active shops only, including:

- Shop ID
- Shop name
- Shop category
- Location
- Address
- Phone number
- Opening hours
- Rating
- Creation date

Inactive shops are excluded from public listings.

#### Customer Search and Filtering

Customers can browse the public shop listing and narrow the results using the customer-facing Shops page.

The available browsing features are:

- **Search by shop name:** Customers can enter a shop name or part of a name to find matching shops.
- **Filter by category:** Customers can select All Shops, Food, or Hair Salon + Nails.
- **Combined filtering:** Search and category filters can be applied together.
- **Active shops only:** Inactive shops are not displayed as available public listings.

Category values used by the API and database:

| Customer-facing filter | API/database value |
|---|---|
| Food | `FOOD` |
| Hair Salon + Nails | `SALON` |
| All Shops | `ALL` (frontend filter only) |

Search and category filtering are performed on the frontend using the active shops returned by `GET /api/shops/public`.

The endpoint does not currently accept search or category query parameters.

Successful response:

```json
{
  "success": true,
  "shops": [
    {
      "shop_id": "shop-uuid",
      "shop_name": "Example Food Shop",
      "shop_type": "FOOD",
      "location": "Bethlehem",
      "address": "Main Street",
      "phone": "0123456789",
      "opening_hours": "08:00 - 17:00",
      "rating": null,
      "created_at": "2026-12-09T10:00:00.000Z"
    }
  ]
}
```

When no active shops exist, the endpoint returns a successful response with an empty `shops` array.

### Get Shop Details

`GET /api/shops/:shop_id`

No authentication is required.

Returns the details of an active shop, including its contact information and category-specific catalogue.

The response contains:

- Shop ID
- Shop name
- Shop category
- Location
- Address
- Phone number
- Opening hours
- Rating
- Active status

**Food businesses (`FOOD`)**

Food businesses return a `menu_items` array containing available menu items only.

Each menu item contains:

- Item ID
- Item name
- Description
- Price
- Image URL
- Availability status
- Creation date

Example response:

```json
{
  "success": true,
  "shop": {
    "shop_id": "shop-uuid",
    "shop_name": "Example Food Shop",
    "shop_type": "FOOD",
    "location": "Bethlehem",
    "address": "Main Street",
    "phone": "0123456789",
    "opening_hours": "08:00 - 17:00",
    "rating": null,
    "is_active": true
  },
  "menu_items": [
    {
      "item_id": "item-uuid",
      "name": "Chicken Burger",
      "description": "Grilled chicken burger",
      "price": "85.00",
      "image_url": null,
      "is_available": true,
      "created_at": "2026-12-09T10:00:00.000Z"
    }
  ],
  "services": []
}
```

Unavailable menu items are excluded from the public shop details response. Food Owners can still view and manage unavailable items through the menu management endpoints.

**Hair Salon + Nails businesses (`SALON`)**

Hair Salon + Nails businesses return a `services` array containing:

- Service ID
- Service name
- Category
- Price
- Duration in minutes
- Availability status
- Creation date

Example response:

```json
{
  "success": true,
  "shop": {
    "shop_id": "shop-uuid",
    "shop_name": "Example Salon",
    "shop_type": "SALON",
    "location": "Bethlehem",
    "address": "Main Street",
    "phone": "0123456789",
    "opening_hours": "08:00 - 17:00",
    "rating": null,
    "is_active": true
  },
  "menu_items": [],
  "services": [
    {
      "service_id": "service-uuid",
      "name": "Haircut",
      "category": "Hair",
      "price": "120.00",
      "duration_minutes": 45,
      "is_available": true,
      "created_at": "2026-12-09T10:00:00.000Z"
    }
  ]
}
```

Inactive or nonexistent shops return HTTP `404`:

```json
{
  "success": false,
  "error": "Shop not found or is currently unavailable."
}
```

### Get Managed Shops

`GET /api/shops`

Requires authentication and one of these roles:

- Admin
- Food Owner
- Salon Owner

Behaviour:

- Admin users receive all registered shops, including inactive shops and owner information.
- Food Owners receive only shops registered under their accounts.
- Salon Owners receive only shops registered under their accounts.

### Register a Shop

`POST /api/shops`

Requires authentication.

Permitted roles and categories:

| Role | Display category | API value |
|---|---|---|
| Food Owner | Food | `FOOD` |
| Salon Owner | Hair Salon + Nails | `SALON` |

Request body for a Food business:

```json
{
  "shop_name": "Example Food Shop",
  "shop_type": "FOOD",
  "location": "Bethlehem",
  "address": "Main Street",
  "phone": "0123456789",
  "opening_hours": "08:00 - 17:00"
}
```

For a Hair Salon + Nails business, use:

```json
{
  "shop_name": "Example Salon",
  "shop_type": "SALON",
  "location": "Bethlehem",
  "address": "Main Street",
  "phone": "0123456789",
  "opening_hours": "08:00 - 17:00"
}
```

Required fields:

- `shop_name`
- `shop_type`
- `address`

Optional fields:

- `location` – Defaults to Bethlehem when not provided.
- `phone`
- `opening_hours`

The authenticated user's ID is automatically stored as the shop owner. Shop categories cannot be changed to another owner's category.

New shops use the database's default active status.

Successful response:

```json
{
  "success": true,
  "message": "Shop registered successfully.",
  "shop": {
    "shop_id": "shop-uuid",
    "owner_id": "user-uuid",
    "shop_name": "Example Food Shop",
    "shop_type": "FOOD",
    "location": "Bethlehem",
    "address": "Main Street",
    "phone": "0123456789",
    "opening_hours": "08:00 - 17:00",
    "is_active": true
  }
}
```

### Update a Shop

`PUT /api/shops/:shop_id`

Requires authentication as a Food Owner or Salon Owner.

Owners can update only shops belonging to their own accounts.

Request body:

```json
{
  "shop_name": "Updated Shop Name",
  "location": "Bethlehem",
  "address": "Updated Street",
  "phone": "0123456789",
  "opening_hours": "09:00 - 18:00"
}
```

Shop ownership and category are not editable through this endpoint.

Successful response:

```json
{
  "success": true,
  "message": "Shop updated successfully.",
  "shop": {
    "shop_id": "shop-uuid",
    "shop_name": "Updated Shop Name",
    "shop_type": "FOOD",
    "location": "Bethlehem",
    "address": "Updated Street",
    "phone": "0123456789",
    "opening_hours": "09:00 - 18:00"
  }
}
```

If the shop does not exist or does not belong to the authenticated owner, the API returns `404`.

### Manage Shop Status

`PATCH /api/shops/:shop_id/status`

Requires authentication as an Admin.

Administrators can activate or deactivate registered shops.

Request body:

```json
{
  "is_active": false
}
```

To reactivate a shop:

```json
{
  "is_active": true
}
```

Successful response:

```json
{
  "success": true,
  "message": "Shop deactivated successfully.",
  "shop": {
    "shop_id": "shop-uuid",
    "shop_name": "Example Food Shop",
    "is_active": false
  }
}
```

Deactivated shops remain available to administrators and their owners but are hidden from public shop listings and public shop details.

### 7.1 Menu Item Management

Menu item management allows Food Owners to create, update and control the availability of menu items belonging to their own Food shops.

Only authenticated users with the `Food Owner` role can access these endpoints. A Food Owner can manage menu items only for a Food shop registered under their account.

Menu items belong to the `menu_items` database table.

Each menu item contains:

- `item_id` – Unique menu item identifier.
- `shop_id` – ID of the Food shop to which the item belongs.
- `name` – Menu item name.
- `description` – Optional item description.
- `price` – Item price. Must be a non-negative number.
- `image_url` – Optional image URL.
- `is_available` – Indicates whether the item is available to customers.
- `created_at` – Date and time the item was created.

#### Get Managed Menu Items

`GET /api/shops/:shop_id/menu-items`

Requires authentication as a Food Owner.

Returns all menu items belonging to the specified Food shop owned by the authenticated user.

Unlike the public shop details endpoint, this endpoint includes both available and unavailable menu items. This allows Food Owners to manage items without permanently removing unavailable products.

Successful response:

```json
{
  "success": true,
  "menu_items": [
    {
      "item_id": "item-uuid",
      "shop_id": "shop-uuid",
      "name": "Chicken Burger",
      "description": "Grilled chicken burger",
      "price": "85.00",
      "image_url": null,
      "is_available": true,
      "created_at": "2026-12-09T10:00:00.000Z"
    },
    {
      "item_id": "another-item-uuid",
      "shop_id": "shop-uuid",
      "name": "Beef Burger",
      "description": "Classic beef burger",
      "price": "95.00",
      "image_url": null,
      "is_available": false,
      "created_at": "2026-12-09T11:00:00.000Z"
    }
  ]
}
```

#### Add a Menu Item

`POST /api/shops/:shop_id/menu-items`

Requires authentication as a Food Owner.

Adds a new menu item to a Food shop owned by the authenticated user.

Request body:

```json
{
  "name": "Chicken Burger",
  "description": "Grilled chicken burger with chips",
  "price": 85,
  "image_url": "https://example.com/chicken-burger.jpg"
}
```

Required fields:

- `name` – Must be a non-empty string.
- `price` – Must be a valid, non-negative number.

Optional fields:

- `description` – Text description of the item.
- `image_url` – Image URL for the item.

New menu items are available by default (`is_available: true`).

Successful response returns HTTP `201` with the created menu item.

#### Update a Menu Item

`PUT /api/shops/:shop_id/menu-items/:item_id`

Requires authentication as a Food Owner.

Updates the details of a menu item belonging to the specified Food shop.

Request body:

```json
{
  "name": "Updated Chicken Burger",
  "description": "Grilled chicken burger with cheese",
  "price": 95,
  "image_url": "https://example.com/updated-burger.jpg"
}
```

The item must belong to the specified shop, and the shop must belong to the authenticated Food Owner.

The endpoint updates the item's name, description, price and image URL. Availability is managed separately through the availability endpoint.

Successful response returns HTTP `200` with the updated menu item.

#### Update Menu Item Availability

`PATCH /api/shops/:shop_id/menu-items/:item_id/availability`

Requires authentication as a Food Owner.

Changes whether a menu item is available to customers.

Request body to make an item unavailable:

```json
{
  "is_available": false
}
```

Request body to make an item available again:

```json
{
  "is_available": true
}
```

The `is_available` field must be a boolean.

Successful response returns HTTP `200` with the updated menu item.

When a menu item is unavailable:

- It remains stored in the database.
- The Food Owner can still view and manage it.
- It is excluded from the public shop details menu.
- Customers cannot see it in the shop's public menu.

#### Menu Item Validation and Permissions

- Only Food Owners can manage menu items.
- Food Owners can only manage menu items belonging to their own Food shops.
- Salon Owners cannot create or manage Food menu items.
- Menu item names cannot be empty.
- Prices must be valid, non-negative numbers.
- Availability must be a boolean value.
- A menu item cannot be updated through another owner's shop.

#### Menu Item API Responses

| Status | Meaning |
|---|---|
| 200 | Menu items retrieved or updated successfully |
| 201 | Menu item created successfully |
| 400 | Invalid or missing menu item information |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 404 | Shop or menu item not found, or shop not owned by the authenticated user |

### Shop API Responses

| Status | Meaning |
|---|---|
| 200 | Shop information retrieved or updated successfully |
| 201 | Shop registered successfully |
| 400 | Missing or invalid shop information |
| 401 | Authentication required |
| 403 | Insufficient permissions or invalid shop category for the user's role |
| 404 | Shop not found, unavailable or not owned by the authenticated user |

## 8. Error Responses

The API uses standard HTTP status codes.

| Status | Meaning |
|---|---|
| 400 | Invalid or missing request data |
| 401 | Authentication required or invalid credentials |
| 403 | Insufficient permissions |
| 404 | Requested route or resource not found |
| 500 | Unexpected server error |

Error responses use this structure:

```json
{
  "success": false,
  "error": "Error description"
}
```

## 9. Database Connectivity

The backend verifies the PostgreSQL connection before starting the HTTP server.

A successful connection displays:

`Database connected successfully`

## 10. Development Commands

Run these commands inside the `backend` directory.

Start the development server:

```bash
npm run dev
```

Build the TypeScript backend:

```bash
npm run build
```

Start the compiled backend:

```bash
npm start
```

Run backend tests:

```bash
npm test -- --runInBand
```
