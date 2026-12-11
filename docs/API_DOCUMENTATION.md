# Bethlehem Hub API Documentation

## 1. Introduction

Bethlehem Hub is a local business platform that connects customers with food businesses and hair salons in Bethlehem.

The API provides functionality for:

- User registration and authentication.
- User profile management.
- Business and shop management.
- Food menu management.
- Salon service management.
- Shopping cart management.
- Food ordering.
- Order history and delivery tracking.
- Role-based access control.
- Salon availability and appointment bookings.

## 2. Base URL

Development:

```text
http://localhost:5000/api
```

## 3. Authentication

The API uses JWT-based authentication.

Authentication is provided through an HTTP-only cookie. Bearer token authentication is also supported.

Protected endpoints require an authenticated user.

### User Roles

| Role | Description |
|---|---|
| Admin | Manages and oversees the platform. |
| Customer | Browses shops, orders food and manages personal orders. |
| Food Owner | Registers and manages food shops and menu items. |
| Salon Owner | Registers and manages salon shops and services. |
| Driver | Manages assigned deliveries. |
| Stylist | Manages salon-related work. |

Admin accounts are not available through public registration.

### Authorization

Protected routes use role-based access control.

A user can only access resources permitted for their assigned role.

Shop owners can manage only shops belonging to their accounts.

## 4. Standard API Responses

Successful responses generally follow this structure:

```json
{
  "success": true,
  "message": "Operation completed successfully."
}
```

Error responses generally follow this structure:

```json
{
  "success": false,
  "error": "An error occurred."
}
```

### HTTP Status Codes

| Status | Description |
|---|---|
| 200 | Request completed successfully. |
| 201 | Resource created successfully. |
| 400 | Invalid request data. |
| 401 | Authentication required. |
| 403 | Insufficient permissions. |
| 404 | Resource not found. |
| 409 | Request conflicts with current resource availability. |
| 500 | Internal server error. |

## 5. API Endpoints Overview

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/register` | Register a new user | Public |
| POST | `/api/auth/login` | Authenticate a user | Public |
| POST | `/api/auth/logout` | Log out the current user | Authenticated |
| GET | `/api/auth/me` | Get the authenticated user | Authenticated |
| POST | `/api/auth/forgot-password` | Request a password reset | Public |
| POST | `/api/auth/reset-password` | Reset a password | Public |
| GET | `/api/profile` | Get the user's profile | Authenticated |
| PUT | `/api/profile` | Update the user's profile | Authenticated |
| GET | `/api/businesses` | List businesses | Authenticated |
| POST | `/api/businesses` | Register a business | Authenticated |
| GET | `/api/shops/public` | List active Food and Hair Salon + Nails shops | Public |
| GET | `/api/shops/:shop_id` | Get active shop details, menu items or services | Public |
| GET | `/api/shops` | Get managed shops | Admin and Shop Owners |
| POST | `/api/shops` | Register a shop | Food Owner and Salon Owner |
| PUT | `/api/shops/:shop_id` | Update a shop | Shop Owner |
| PATCH | `/api/shops/:shop_id/status` | Activate or deactivate a shop | Admin |
| GET | `/api/shops/:shop_id/menu-items` | Get managed food menu items | Food Owner |
| POST | `/api/shops/:shop_id/menu-items` | Create a menu item | Food Owner |
| PUT | `/api/shops/:shop_id/menu-items/:item_id` | Update a menu item | Food Owner |
| PATCH | `/api/shops/:shop_id/menu-items/:item_id/availability` | Update menu item availability | Food Owner |
| GET | `/api/shops/:shop_id/services` | Get managed salon services | Salon Owner |
| POST | `/api/shops/:shop_id/services` | Create a salon service | Salon Owner |
| PUT | `/api/shops/:shop_id/services/:service_id` | Update a salon service | Salon Owner |
| PATCH | `/api/shops/:shop_id/services/:service_id/availability` | Update salon service availability | Salon Owner |
| GET | `/api/shops/:shop_id/working-hours` | Get salon working hours | Salon Owner |
| PUT | `/api/shops/:shop_id/working-hours` | Configure salon working hours | Salon Owner |
| GET | `/api/shops/:shop_id/availability?service_id=:service_id&date=YYYY-MM-DD` | Get available appointment time slots | Public |
| POST | `/api/bookings` | Create a salon booking and payment | Customer |

## 6. Authentication and User Management

### 6.1 User Registration

`POST /api/auth/register`

Registers a new user.

Example request:

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "Password123!",
  "phone": "0123456789",
  "role": "Customer",
  "notification_preference": "Email"
}
```

Supported registration roles:

- Customer
- Food Owner
- Salon Owner
- Driver
- Stylist

Admin registration is restricted.

### 6.2 User Login

`POST /api/auth/login`

Authenticates an existing user.

Example request:

```json
{
  "email": "john@example.com",
  "password": "Password123!"
}
```

### 6.3 User Logout

`POST /api/auth/logout`

Logs out the authenticated user and clears the authentication cookie.

**Access:** Authenticated users.

### 6.4 Get Current User

`GET /api/auth/me`

Returns the authenticated user's account information.

**Access:** Authenticated users.

### 6.5 Forgot Password

`POST /api/auth/forgot-password`

Requests a password reset email.

Example request:

```json
{
  "email": "john@example.com"
}
```

### 6.6 Reset Password

`POST /api/auth/reset-password`

Resets a password using a valid password reset token.

Example request:

```json
{
  "token": "password-reset-token",
  "password": "NewPassword123!"
}
```

Password reset tokens expire after 30 minutes.

### 6.7 Get User Profile

`GET /api/profile`

Returns the authenticated user's profile.

**Access:** Authenticated users.

### 6.8 Update User Profile

`PUT /api/profile`

Updates the authenticated user's profile information.

Example request:

```json
{
  "name": "John Doe",
  "phone": "0123456789",
  "notification_preference": "Both"
}
```

The user's email address and role cannot be changed through profile updates.

Supported notification preferences:

- Phone
- Email
- Both

**Access:** Authenticated users.

## 7. Shop Management

### 7.1 Public Shop Listing

`GET /api/shops/public`

Returns all active shops.

**Access:** Public.

Returned shop information includes:

- Shop ID
- Shop name
- Shop category
- Location
- Address
- Phone number
- Opening hours
- Rating
- Creation date

Example response:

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

### 7.2 Get Shop Details

`GET /api/shops/:shop_id`

Returns details for an active shop.

For FOOD shops, the response includes available menu items.

For SALON shops, the response includes available services.

Unavailable menu items and services are excluded from public shop details.

**Access:** Public.

Example Food Shop response:

```json
{
  "success": true,
  "shop": {
    "shop_id": "shop-uuid",
    "shop_name": "Example Food Shop",
    "shop_type": "FOOD",
    "location": "Bethlehem",
    "address": "Main Street",
    "is_active": true
  },
  "menu_items": [
    {
      "item_id": "item-uuid",
      "name": "Beef Burger",
      "description": "Fresh beef burger",
      "price": "76.00",
      "image_url": null,
      "is_available": true
    }
  ],
  "services": []
}
```

Example Salon response:

```json
{
  "success": true,
  "shop": {
    "shop_id": "shop-uuid",
    "shop_name": "Example Hair Salon",
    "shop_type": "SALON",
    "location": "Bethlehem",
    "address": "Main Street",
    "is_active": true
  },
  "menu_items": [],
  "services": [
    {
      "service_id": "service-uuid",
      "name": "Haircut",
      "category": "Hair",
      "description": "Professional haircut and styling.",
      "price": "150.00",
      "duration_minutes": 45,
      "is_available": true
    }
  ]
}
```

### 7.3 Get Managed Shops

`GET /api/shops`

Returns shops managed by the authenticated user.

Admins can view all registered shops, including owner information.

Shop Owners can view their own shops.

**Access:** Admin, Food Owner and Salon Owner.

### 7.4 Register a Shop

`POST /api/shops`

Registers a new shop for the authenticated owner.

Example Food Shop request:

```json
{
  "shop_name": "Bethlehem Test Kitchen",
  "shop_type": "FOOD",
  "location": "Bethlehem",
  "address": "Main Street",
  "phone": "0123456789",
  "opening_hours": "08:00 - 17:00"
}
```

Example Salon request:

```json
{
  "shop_name": "Example Hair Salon",
  "shop_type": "SALON",
  "location": "Bethlehem",
  "address": "Main Street",
  "phone": "0123456789",
  "opening_hours": "08:00 - 17:00"
}
```

Shop categories:

- `FOOD` — Food
- `SALON` — Hair Salon + Nails

Food Owners can register FOOD shops only.

Salon Owners can register SALON shops only.

**Access:** Food Owner and Salon Owner.

### 7.5 Update a Shop

`PUT /api/shops/:shop_id`

Updates an existing shop owned by the authenticated user.

Example request:

```json
{
  "shop_name": "Updated Shop Name",
  "location": "Bethlehem",
  "address": "Updated Main Street",
  "phone": "0123456789",
  "opening_hours": "09:00 - 18:00"
}
```

**Access:** Food Owner and Salon Owner.

### 7.6 Update Shop Status

`PATCH /api/shops/:shop_id/status`

Activates or deactivates a shop.

Example request:

```json
{
  "is_active": false
}
```

**Access:** Admin.

## 8. Food Menu Management

Food Owners can manage menu items belonging to their own FOOD shops.

### 8.1 Get Managed Menu Items

`GET /api/shops/:shop_id/menu-items`

Returns all menu items belonging to the specified food shop, including unavailable items.

**Access:** Food Owner.

### 8.2 Create a Menu Item

`POST /api/shops/:shop_id/menu-items`

Example request:

```json
{
  "name": "Beef Burger",
  "description": "Fresh beef burger with chips.",
  "price": 76,
  "image_url": null
}
```

Validation:

- Name is required.
- Price must be a valid non-negative number.
- Description must be text or null.
- Image URL must be text or null.

**Access:** Food Owner.

### 8.3 Update a Menu Item

`PUT /api/shops/:shop_id/menu-items/:item_id`

Updates an existing menu item.

Example request:

```json
{
  "name": "Cheese Burger",
  "description": "Beef burger with cheese and chips.",
  "price": 85,
  "image_url": null
}
```

**Access:** Food Owner.

### 8.4 Update Menu Item Availability

`PATCH /api/shops/:shop_id/menu-items/:item_id/availability`

Example request:

```json
{
  "is_available": false
}
```

Set `is_available` to `false` to make a menu item unavailable.

Set it to `true` to make the item available again.

**Access:** Food Owner.

## 9. Salon Service Management

Salon Owners can create, view, edit and disable services belonging to their own SALON shops.

Each salon service includes:

- Service name
- Category
- Description
- Price
- Duration in minutes
- Availability status
- Creation date

All salon service-management endpoints require authentication and the `Salon Owner` role.

### 9.1 Get Managed Services

`GET /api/shops/:shop_id/services`

Returns all services belonging to the authenticated Salon Owner's shop.

The managed service listing includes both available and unavailable services.

**Access:** Salon Owner.

Example response:

```json
{
  "success": true,
  "services": [
    {
      "service_id": "service-uuid",
      "shop_id": "shop-uuid",
      "name": "Haircut",
      "category": "Hair",
      "description": "Professional haircut and styling.",
      "price": "150.00",
      "duration_minutes": 45,
      "is_available": true,
      "created_at": "2026-12-11T10:00:00.000Z"
    }
  ]
}
```

### 9.2 Create a Service

`POST /api/shops/:shop_id/services`

Creates a new service for the specified salon.

Example request:

```json
{
  "name": "Haircut",
  "category": "Hair",
  "description": "Professional haircut and styling.",
  "price": 150,
  "duration_minutes": 45
}
```

Validation:

- `name` is required and must be a non-empty string.
- `category` is required and must be a non-empty string.
- `description` is optional and must be text or null.
- `price` must be a finite number greater than or equal to zero.
- `duration_minutes` must be a positive whole number.

New services are available by default.

Successful response: `201 Created`.

Example response:

```json
{
  "success": true,
  "message": "Service created successfully.",
  "service": {
    "service_id": "service-uuid",
    "shop_id": "shop-uuid",
    "name": "Haircut",
    "category": "Hair",
    "description": "Professional haircut and styling.",
    "price": "150.00",
    "duration_minutes": 45,
    "is_available": true
  }
}
```

**Access:** Salon Owner.

### 9.3 Update a Service

`PUT /api/shops/:shop_id/services/:service_id`

Updates an existing service belonging to the specified salon.

Example request:

```json
{
  "name": "Premium Haircut",
  "category": "Hair",
  "description": "Premium haircut and styling.",
  "price": 180,
  "duration_minutes": 60
}
```

The same validation rules used when creating a service apply when updating it.

**Access:** Salon Owner.

### 9.4 Update Service Availability

`PATCH /api/shops/:shop_id/services/:service_id/availability`

Updates the availability of an existing salon service.

Example request:

```json
{
  "is_available": false
}
```

Set `is_available` to `false` to disable a service.

Set `is_available` to `true` to make the service available again.

Unavailable services remain visible in the Salon Owner's managed service listing but are excluded from public shop details.

**Access:** Salon Owner.

### 9.5 Salon Service Management Rules

- Salon Owners can only manage services belonging to their own SALON shops.
- Food Owners cannot manage salon services.
- Customers cannot access salon service-management endpoints.
- The backend verifies shop ownership before creating, updating or changing service availability.
- Services must belong to the specified shop.
- Service prices cannot be negative.
- Service duration must be a positive whole number.
- Managed service listings include available and unavailable services.
- Public shop details display available services only.
- Invalid request data returns `400 Bad Request`.
- Unauthorized roles return `403 Forbidden`.
- Missing or unowned shops and services return `404 Not Found`.

## 10. Salon Availability and Bookings

Salon Owners can configure the days and hours their salons accept appointments. Customers can check available appointment slots and create bookings for available services.

### 10.1 Get Salon Working Hours

`GET /api/shops/:shop_id/working-hours`

Returns the configured working hours for a salon owned by the authenticated Salon Owner.

**Access:** Salon Owner.

Example response:

```json
{
  "success": true,
  "data": [
    {
      "working_hours_id": "working-hours-uuid",
      "shop_id": "shop-uuid",
      "day_of_week": 1,
      "is_working_day": true,
      "opening_time": "08:00:00",
      "closing_time": "17:00:00"
    }
  ]
}
```

The `day_of_week` values are:

- `1` — Monday
- `2` — Tuesday
- `3` — Wednesday
- `4` — Thursday
- `5` — Friday
- `6` — Saturday
- `7` — Sunday

The response contains configured days. A salon with no saved working hours returns an empty `data` array.

### 10.2 Configure Salon Working Hours

`PUT /api/shops/:shop_id/working-hours`

Creates or updates the salon's working hours. The request must include exactly seven entries, one for each day of the week.

Example request:

```json
{
  "working_hours": [
    {
      "day_of_week": 1,
      "is_working_day": true,
      "opening_time": "08:00",
      "closing_time": "17:00"
    },
    {
      "day_of_week": 2,
      "is_working_day": true,
      "opening_time": "08:00",
      "closing_time": "17:00"
    },
    {
      "day_of_week": 3,
      "is_working_day": true,
      "opening_time": "08:00",
      "closing_time": "17:00"
    },
    {
      "day_of_week": 4,
      "is_working_day": true,
      "opening_time": "08:00",
      "closing_time": "17:00"
    },
    {
      "day_of_week": 5,
      "is_working_day": true,
      "opening_time": "08:00",
      "closing_time": "17:00"
    },
    {
      "day_of_week": 6,
      "is_working_day": true,
      "opening_time": "08:00",
      "closing_time": "14:00"
    },
    {
      "day_of_week": 7,
      "is_working_day": false,
      "opening_time": null,
      "closing_time": null
    }
  ]
}
```

Validation:

- Exactly seven day entries are required.
- Each weekday from `1` to `7` must appear exactly once.
- `is_working_day` must be a boolean.
- Working days require valid `HH:MM` opening and closing times.
- Closing time must be later than opening time.
- Non-working days must have `null` opening and closing times.
- The salon must belong to the authenticated Salon Owner.

Successful response:

```json
{
  "success": true,
  "message": "Salon working hours updated successfully."
}
```

**Access:** Salon Owner.

### 10.3 Get Available Appointment Slots

`GET /api/shops/:shop_id/availability?service_id=:service_id&date=YYYY-MM-DD`

Returns available appointment start times for an available service on the requested date.

Example request:

```text
GET /api/shops/shop-uuid/availability?service_id=service-uuid&date=2026-12-14
```

**Access:** Public.

Example response:

```json
{
  "success": true,
  "data": {
    "date": "2026-12-14",
    "service_id": "service-uuid",
    "duration_minutes": 60,
    "available_slots": [
      "08:00",
      "08:30",
      "09:00",
      "09:30"
    ]
  }
}
```

Availability rules:

- The salon must be active.
- The service must belong to the specified salon and be available.
- The requested date cannot be in the past.
- The salon must be configured as open on the selected weekday.
- Appointment start times are generated at 30-minute intervals from the salon's opening time.
- The service duration determines the appointment end time.
- An appointment must finish by the salon's closing time.
- Existing bookings with status `PENDING`, `ACCEPTED`, `CONFIRMED` or `STARTED` block overlapping appointment times.
- Bookings with status `CANCELLED`, `REJECTED` or `COMPLETED` do not block availability.
- A closed day returns an empty `available_slots` array.

### 10.4 Create a Salon Booking

`POST /api/bookings`

Creates a salon booking and its associated payment record in a single database transaction.

**Access:** Customer.

Example request:

```json
{
  "shop_id": "shop-uuid",
  "service_id": "service-uuid",
  "booking_date": "2026-12-14",
  "time_slot": "09:00",
  "service_location": "SALON",
  "payment_method": "CASH"
}
```

Supported values:

- `service_location`: `SALON` or `HOME`.
- `payment_method`: `CASH`, `CARD` or `EFT`.
- `booking_date`: a valid date in `YYYY-MM-DD` format.
- `time_slot`: a valid start time in `HH:MM` format.

Booking rules:

- The salon must exist, be active and have type `SALON`.
- The selected service must belong to the salon and be available.
- The salon must be open on the selected date.
- The appointment must fit within the salon's working hours.
- The start time must be on a 30-minute clock interval.
- Existing active bookings cannot overlap the requested appointment.
- Booking conflicts return `409 Conflict`.
- The booking is created with status `PENDING`.
- The home-service travel fee is R30. The salon-service travel fee is R0.
- The booking total is the service price plus the applicable travel fee.
- `CASH` and `CARD` payments are initially `UNPAID`.
- `EFT` payments are initially `AWAITING_VERIFICATION`.
- A payment record is created for the booking in the same transaction. If either insert fails, the transaction is rolled back.

Example successful response:

```json
{
  "success": true,
  "message": "Salon booking created successfully.",
  "data": {
    "booking_id": "booking-uuid",
    "shop_id": "shop-uuid",
    "service_id": "service-uuid",
    "booking_date": "2026-12-14",
    "time_slot": "09:00:00",
    "service_location": "SALON",
    "travel_fee": "0.00",
    "total": "150.00",
    "status": "PENDING",
    "payment_method": "CASH",
    "payment_status": "UNPAID"
  }
}
```

### 10.5 Salon Booking and Availability Rules

- Only Salon Owners can configure working hours for their own salons.
- Customers can view availability without authentication.
- Only authenticated Customers can create salon bookings.
- A booking cannot be made for an unavailable service or a closed day.
- Appointment duration is taken from the selected service.
- Overlapping active bookings are prevented at the salon level.
- The booking and payment records are saved together.
- Invalid request data returns `400 Bad Request`.
- Missing or unowned salons and unavailable services return `404 Not Found`.
- Closed days, unavailable appointment times and booking conflicts return `409 Conflict`.
- Unauthorized requests return `401 Unauthorized` or `403 Forbidden`, as applicable.

## 11. Development Commands

### Backend

Install dependencies:

```bash
cd backend
npm install
```

Run the development server:

```bash
npm run dev
```

Run tests:

```bash
npm test -- --runInBand
```

Build the backend:

```bash
npm run build
```

### Frontend

Install dependencies:

```bash
cd frontend
npm install
```

Run the development server:

```bash
npm run dev
```

Run TypeScript checks:

```bash
npx tsc --noEmit
```

Run the frontend build:

```bash
npm run build
```