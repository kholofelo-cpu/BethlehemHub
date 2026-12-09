
# BethlehemHub Authentication

## 1. Overview

BethlehemHub uses email and password authentication with JSON Web Tokens (JWT) stored in HTTP-only cookies.

The authentication system supports:
- User registration.
- Secure password hashing using bcrypt.
- Login and logout.
- Session persistence after refreshing the browser.
- Role-based access control.
- Protected frontend routes.

## 2. Registration

**Endpoint:** `POST /api/auth/register`

Registration requires:
- Full name
- Email address
- Password (minimum 8 characters)
- Phone number
- Address
- Notification preference
- Account role

Supported public roles:
- Customer
- Food Owner
- Salon Owner
- Driver
- Stylist

Passwords are hashed using bcrypt before being stored in the database.

After successful registration, users are redirected to the login page.

## 3. Login

**Endpoint:** `POST /api/auth/login`

Required fields:
- Email address
- Password

On successful login:
1. The backend verifies the email and password.
2. A JWT session token is generated.
3. The token is stored in an HTTP-only cookie.
4. The user's account information is returned to the frontend.

Invalid credentials return a generic authentication error.

## 4. Session Management

The session cookie is named:

`bethlehemhub_session`

Cookie configuration:
- HTTP-only: JavaScript cannot directly access the cookie.
- SameSite: Lax.
- Secure: Enabled in production.
- Path: `/`.
- Session duration: 8 hours.

The frontend sends cookies with API requests using `credentials: include`.

## 5. Authentication Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register an account |
| POST | `/api/auth/login` | Log in |
| POST | `/api/auth/logout` | Log out |
| GET | `/api/auth/me` | Retrieve current user |

Protected requests require a valid session.

## 6. Role-Based Access

The application supports these roles:

| Role | Dashboard |
|---|---|
| Admin | `/admin` |
| Food Owner | `/food-owner` |
| Salon Owner | `/salon-owner` |
| Driver | `/driver` |
| Stylist | `/stylist` |
| Customer | `/customer` |

The frontend uses `ProtectedRoute` to restrict access to authenticated users and permitted roles.

Users without the required role are redirected to the homepage.

## 7. Public and Protected Pages

### Public pages
- `/`
- `/login`
- `/register`

### Protected pages
- `/businesses`
- `/events`
- `/jobs`
- `/properties`
- `/news`
- Role-specific dashboards.

The homepage remains accessible without authentication.

## 8. Logout

**Endpoint:** `POST /api/auth/logout`

Logout clears the session cookie and removes the authenticated user from the frontend authentication context.

## 9. Configuration

The backend environment file must contain:

`FRONTEND_URL=http://localhost:5174`

Use the actual frontend origin configured for the environment.

The backend must also have:
- `DATABASE_URL`
- `JWT_SECRET`

For production, configure HTTPS and the correct frontend origin.

## 10. Testing

The following authentication scenarios were manually tested:

- Successful account registration.
- Successful login.
- Invalid credentials rejected.
- Redirect to the correct role dashboard.
- Session remains active after refreshing the browser.
- Logout clears the session.
- Protected pages redirect unauthenticated users to login.
- Public homepage remains accessible without login.
- Navbar displays the correct authentication controls.

