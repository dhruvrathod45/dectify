# DECTIFY Lead Management & Scoring Backend

A production-grade, high-performance, and scalable Node.js + TypeScript REST API built for lead processing, scoring, and bulk ingestion. It integrates Prisma ORM (PostgreSQL), Zod request validation, API Key / JWT Authentication, Swagger OpenAPI specs, and complete containerization using Docker.

---

## 📖 Table of Contents
1. [Project Overview](#-project-overview)
2. [Architecture Diagram](#-architecture-diagram)
3. [Tech Stack](#-tech-stack)
4. [Environment Variables](#-environment-variables)
5. [Setup & Database Migration](#-setup--database-migration)
6. [Run Commands](#-run-commands)
7. [Docker Commands](#-docker-commands)
8. [Testing & Coverage](#-testing--coverage)
9. [Swagger Documentation](#-swagger-documentation)
10. [Example API Requests (cURL)](#-example-api-requests-curl)
11. [Design Decisions](#-design-decisions)
12. [Future Improvements](#-future-improvements)

---

## 🌟 Project Overview
This service provides standard RESTful endpoints to manage leads (CRUD), perform advanced filtering, sorting, and offset pagination. It features:
- **Lead Ingestion**: Individual creation and bulk CSV import of leads via multipart file upload.
- **Lead Scoring Service**: Dynamically scores every lead based on a complex algorithm of budget alignment, inquiry recency, message existence, and marketing source quality.
- **Score Recalculation**: Automatically recalculates and saves new scores if a lead's source, budget, inquiry date, or message is modified.
- **Secure Guards**: Protects routes using dual-auth middlewares supporting both static API Keys (`X-API-Key`) and dynamic JSON Web Tokens (`Authorization: Bearer <token>`).

---

## 📐 Architecture Diagram

```mermaid
graph TD
    Client[Client / Curl / Postman] -->|HTTP Requests| App[Express App]
    App -->|Global Middlewares| CORS["CORS & Body Parsers"]
    CORS -->|Auth Guard| Auth["Auth Middleware (API Key & JWT)"]
    Auth -->|Validator| Validation["Zod Request Validator"]
    Validation -->|Route Handlers| Controllers["Controllers (Lead / Auth)"]
    Controllers -->|Business Logic| Service["Lead Service"]
    Service -->|Calculations| Scoring["Lead Scoring Service"]
    Service -->|DB Operations| Repository["Lead Repository"]
    Repository -->|ORM Client| PrismaClient["Prisma Client"]
    PrismaClient -->|SQL Query| Postgres[("PostgreSQL Database")]
```

---

## 🛠️ Tech Stack
- **Backend Core**: Node.js (v22), TypeScript (Strict Mode), Express.js
- **Database Layer**: PostgreSQL, Prisma ORM
- **Authentication**: API Key, JWT (JSON Web Tokens)
- **Validation**: Zod
- **Documentation**: Swagger UI, OpenAPI v3 Spec
- **File Upload**: Multer, CSV-Parser
- **Test Framework**: Jest, Supertest, ts-jest
- **Code Quality**: ESLint, Prettier
- **CI/CD & Devops**: GitHub Actions, Docker, Docker Compose

---

## 🔑 Environment Variables
Create a `.env` file in the root directory. You can use the values below or reference `.env.example`:

```env
PORT=5000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/dectify?schema=public
API_KEY=dectify_api_key_secret_2026
JWT_SECRET=dectify_jwt_secret_key_extremely_secure_2026
ADMIN_USERNAME=admin
ADMIN_PASSWORD=admin123
NODE_ENV=development
```

---

## 🚀 Setup & Database Migration

### Prerequisites
- Node.js (v20+ recommended)
- PostgreSQL running locally or in Docker

### Installation
1. Clone the repository and install packages:
   ```bash
   git clone https://github.com/dhruvrathod45/dectify.git
   cd dectify
   npm install
   ```

2. Initialize and apply migrations to your local PostgreSQL instance:
   ```bash
   npx prisma migrate dev --name init
   ```
   *Note: This automatically generates the client. If you only want to compile the client, run `npx prisma generate`.*

---

## ⚙️ Run Commands

### Development Server
Starts the server with live-reloading (nodemon + ts-node):
```bash
npm run dev
```

### Production Build & Run
Compile TypeScript source code to native Javascript and run the server:
```bash
npm run build
npm run start
```

---

## 🐳 Docker Commands

You can spin up the entire application (PostgreSQL + Backend REST API) with a single command:

```bash
# Start container orchestration
docker compose up --build

# Run in background (detached mode)
docker compose up -d

# Stop and remove containers/volumes
docker compose down -v
```
The Docker setup uses a multi-stage compilation that optimizes bundle sizes, runs database migrations automatically (`prisma db push`), and starts the server on port `5000`.

---

## 🧪 Testing & Coverage

We maintain a comprehensive test suite (40+ test cases) checking all scoring calculations, CRUD APIs, filters, missing headers, validation structures, and CSV parsing:

```bash
# Run all tests
npm run test

# Run tests and generate HTML coverage reports
npm run test:coverage
```

The test coverage covers:
- **Unit Tests**: Linear decays, message boost clamping, source weights, and invalid budgets.
- **Integration Tests**: JWT logins, route guards, lead search filters, CRUD, and file uploads.

---

## 📄 Swagger Documentation
With the server running, access Swagger's interactive documentation at:
- **Swagger UI**: [http://localhost:5000/api-docs](http://localhost:5000/api-docs)
- **Health Endpoint**: [http://localhost:5000/health](http://localhost:5000/health)

---

## 📥 Example API Requests (cURL)

### 1. Generate JWT Bearer Token (Authentication)
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

### 2. Create a Lead (API Key Auth)
```bash
curl -X POST http://localhost:5000/api/leads \
  -H "X-API-Key: dectify_api_key_secret_2026" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Jane Doe",
    "email": "jane@example.com",
    "phone": "+919876543210",
    "source": "Referral",
    "budgetInr": 12000000,
    "location": "Mumbai",
    "propertyType": "3 BHK Apartment",
    "inquiryDate": "2026-06-11T12:00:00.000Z",
    "message": "Looking for a home."
  }'
```

### 3. Retrieve Leads (JWT Auth, Paginated, Sorted by Score)
```bash
curl -X GET "http://localhost:5000/api/leads?sortBy=score&order=desc&page=1&pageSize=10" \
  -H "Authorization: Bearer <PASTE_YOUR_JWT_HERE>"
```

### 4. Search and Filter Leads (API Key Auth)
```bash
curl -X GET "http://localhost:5000/api/leads?source=Google&minScore=70&maxScore=100" \
  -H "X-API-Key: dectify_api_key_secret_2026"
```

### 5. Update a Lead (Triggers Score Recalculation)
```bash
curl -X PUT http://localhost:5000/api/leads/d3b07384-d113-4956-a5cc-9c6a1e345b12 \
  -H "X-API-Key: dectify_api_key_secret_2026" \
  -H "Content-Type: application/json" \
  -d '{"budgetInr": 25000000}'
```

### 6. Delete a Lead
```bash
curl -X DELETE http://localhost:5000/api/leads/d3b07384-d113-4956-a5cc-9c6a1e345b12 \
  -H "X-API-Key: dectify_api_key_secret_2026"
```

### 7. Bulk Import CSV (Multipart File Upload)
```bash
curl -X POST http://localhost:5000/api/leads/import \
  -H "X-API-Key: dectify_api_key_secret_2026" \
  -F "file=@sample_leads.csv"
```

---

## 🛠️ Design Decisions
- **Loose-Casing CSV Mapping**: The service maps column headers dynamically using case-insensitive regex sanitization, meaning columns like `Budget INR`, `budget_inr`, or `BudgetInr` resolve to the correct fields.
- **Stateless Score Computations**: Calculations are done using standard Math functions. Updates trigger a database fetch, merging parameters, and scoring recalculation to prevent stale client records.
- **Mocked Persistence in CI**: Database client mocking in Jest enables quick, zero-config integration runs on platforms like GitHub Actions.

---

## 📈 Future Improvements
- **Bulk Insert Chunking**: Implement chunk size limits (e.g. 500 records per query batch) during bulk inserts to handle extremely large CSV uploads without database transaction exhaustion.
- **Search Indices**: Add compound database indices on `(source, score)` and `(createdAt)` inside `schema.prisma` to scale search queries containing heavy filter criteria.
