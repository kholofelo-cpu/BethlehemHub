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
- Forgot password and password reset via email.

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
| POST | `/api/auth/forgot-password` | Request a password reset email |
| POST | `/api/auth/reset-password` | Reset a password using a valid token |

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
- `/forgot-password`
- `/reset-password`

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

## 9. Forgot Password

**Endpoint:** `POST /api/auth/forgot-password`

Users who cannot remember their passwords can request a password reset link.

### Request body

```json
{
  "email": "user@example.com"
}
```

### Workflow

1. The user enters their registered email address on `/forgot-password`.
2. The backend looks up the account using the email address.
3. A cryptographically secure random reset token is generated.
4. Only the SHA-256 hash of the token is stored in the database.
5. The reset token expires after 30 minutes.
6. Previous unused reset tokens for the account are invalidated.
7. An email containing the reset link is sent using Brevo SMTP.

For security, the endpoint returns a generic response whether or not the email address belongs to an account. This helps prevent account enumeration.

## 10. Reset Password

**Endpoint:** `POST /api/auth/reset-password`

Users can create a new password using the reset link received by email.

### Request body

```json
{
  "token": "RESET_TOKEN_FROM_EMAIL",
  "password": "NewSecurePassword123"
}
```

### Password requirements

- Minimum of 8 characters.
- Password confirmation is checked by the frontend.

### Security measures

- Reset tokens expire after 30 minutes.
- Only hashed tokens are stored in the