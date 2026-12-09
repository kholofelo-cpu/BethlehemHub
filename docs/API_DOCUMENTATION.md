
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
  "password": "Password123"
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

Protected endpoints require:

`Authorization: Bearer YOUR_TOKEN`

## 4. API Endpoints

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| GET | `/` | API health response | No |
| POST | `/api/auth/register` | Register a user | No |
| POST | `/api/auth/login` | Log in | No |
| GET | `/api/businesses` | List businesses | No |
| POST | `/api/businesses` | Create a business | Yes |
| GET | `/api/events` | List events | No |
| POST | `/api/events` | Create an event | Yes |
| GET | `/api/jobs` | List jobs | No |
| POST | `/api/jobs` | Create a job | Yes |
| GET | `/api/properties` | List properties | No |
| POST | `/api/properties` | Create a property | Yes |
| GET | `/api/news` | List news | No |
| POST | `/api/news` | Create news | Yes |
| GET | `/api/churches` | List churches | No |
| GET | `/api/schools` | List schools | No |
| GET | `/api/ads` | List active advertisements | No |

## 5. Error Responses

The API uses standard HTTP status codes.

| Status | Meaning |
|---|---|
| 400 | Invalid or missing request data |
| 401 | Authentication required or invalid credentials |
| 404 | Requested route not found |
| 500 | Unexpected server error |

Error responses use this structure:

```json
{
  "success": false,
  "error": "Error description"
}
```

## 6. Database Connectivity

The backend verifies the PostgreSQL connection before starting the HTTP server.

A successful connection displays:

`Database connected successfully`

## 7. Development Commands

Run these commands inside the `backend` directory:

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
