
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
| GET | `/api/businesses` | List businesses | No |
| POST | `/api/businesses` | Create a business | Admin |
| GET | `/api/shops/public` | List active Food and Hair Salon + Nails businesses | No |
| GET | `/api/shops/:shop_id` | Get active shop details, menu items or services | No |
| GET | `/api/shops` | List shops managed by the authenticated user or all shops for Admin | Admin, Food Owner, Salon Owner |
| POST | `/api/shops` | Register a Food or Hair Salon + Nails business | Food Owner, Salon Owner |
| PUT | `/api/shops/:shop_id` | Update an owned shop | Food Owner, Salon Owner |
| PATCH | `/api/shops/:shop_id/status` | Activate or deactivate a shop | Admin |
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

## 5. User Profile Management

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

## 6. Shop Registration and Management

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

Food businesses return a `menu_items` array containing:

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

Unavailable menu items and services are included with `is_available: false` so customers can see their availability status.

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

### Shop API Responses

| Status | Meaning |
|---|---|
| 200 | Shop information retrieved or updated successfully |
| 201 | Shop registered successfully |
| 400 | Missing or invalid shop information |
| 401 | Authentication required |
| 403 | Insufficient permissions or invalid shop category for the user's role |
| 404 | Shop not found, unavailable or not owned by the authenticated user |

## 7. Error Responses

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

## 8. Database Connectivity

The backend verifies the PostgreSQL connection before starting the HTTP server.

A successful connection displays:

`Database connected successfully`

## 9. Development Commands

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
