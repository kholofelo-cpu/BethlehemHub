# BethlehemHub

BethlehemHub is a web-based community platform designed to bring local services, businesses, opportunities and community information together in one accessible place.

## Project Overview

The project aims to provide a central platform where community members can discover local businesses, services, events and opportunities.

The application is developed as a full-stack web application with a React frontend and a Node.js/Express backend connected to PostgreSQL.

## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- CSS

### Backend
- Node.js
- Express.js
- TypeScript
- PostgreSQL
- JSON Web Tokens (JWT)
- bcryptjs
- dotenv

## Project Structure

```text
BethlehemHub/
├── backend/
│   ├── src/
│   │   └── index.ts
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
│
├── docs/
│   ├── Wireframes/
│   ├── Planning document.docx
│   └── BETHLEHEM HUB Data modeling.docx
│
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before running the project:

- Node.js
- npm
- Git
- PostgreSQL database (Supabase can be used as the PostgreSQL provider)

## Getting Started

Clone the repository:

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd BethlehemHub
```

### 1. Backend Setup

Open a terminal:

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference.

Configure the following environment variables:

```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_random_secret
PORT=5000
```

Start the development server:

```bash
npm run dev
```

The backend API runs on:

http://localhost:5000

### 2. Frontend Setup

Open another terminal from the project root:

```bash
cd frontend
npm install
npm run dev
```

Vite displays the local frontend URL in the terminal, usually:

http://localhost:5173

### 3. Build the Backend

From the backend directory:

```bash
npm run build
```

### 4. Build the Frontend

From the frontend directory:

```bash
npm run build
```

## API Overview

The backend currently exposes endpoints for:

- Authentication
- Businesses
- Events
- Jobs
- Properties
- News
- Churches
- Schools
- Advertisements

API routes use the `/api` prefix.

## Environment Variables

Never commit real environment files or database credentials.

The backend `.env` file should remain private. Use `.env.example` to document the required configuration variables.

## Development Guidelines

- Keep frontend and backend code organized separately.
- Use environment variables for sensitive configuration.
- Validate user input before processing requests.
- Protect private API endpoints with authentication.
- Never commit passwords, tokens or database credentials.
- Test changes before committing them.
- Keep project documentation updated.

## Project Status

BethlehemHub is under active development. Features and documentation will be updated as development progresses.

## License

License information will be added when the project's licensing terms are finalized.
