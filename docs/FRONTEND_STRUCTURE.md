@'
# BethlehemHub Frontend Structure

## 1. Overview

BethlehemHub uses React, TypeScript and Vite to provide a responsive, mobile-friendly community platform.

React Router DOM handles client-side navigation, while a central API service manages communication with the backend.

## 2. Technology Stack

- React
- TypeScript
- Vite
- React Router DOM
- CSS
- Fetch API

## 3. Project Structure

The frontend source code is organised into the following areas:

```text
frontend/
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── common/
│   │   │   ├── PageHeader.tsx
│   │   │   ├── Loading.tsx
│   │   │   └── ErrorMessage.tsx
│   │   └── layout/
│   │       ├── Navbar.tsx
│   │       ├── Footer.tsx
│   │       ├── MainLayout.tsx
│   │       └── common/
│   │           └── ResourcePage.tsx
│   ├── context/
│   ├── pages/
│   │   ├── HomePage.tsx
│   │   ├── BusinessesPage.tsx
│   │   ├── EventsPage.tsx
│   │   ├── JobsPage.tsx
│   │   ├── PropertiesPage.tsx
│   │   ├── NewsPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   └── NotFoundPage.tsx
│   ├── routes/
│   │   └── AppRoutes.tsx
│   ├── services/
│   │   └── api.ts
│   ├── types/
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   └── main.tsx
├── .env.example
└── package.json