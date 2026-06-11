# DECTIFY Backend Architecture & Design Report

This report outlines the architectural decisions, structural tradeoffs, data handling mechanisms, and verification strategies employed in the DECTIFY Lead Management and Scoring backend.

---

## 1. Architectural Decisions & Patterns

The application is engineered using **TypeScript** and **Node.js** with an **Express.js** framework. It implements a layered, scalable architecture based on SOLID principles:
- **Repository Pattern**: Extends database interactions into a specialized data access layer (`LeadRepository`). This decouples Prisma ORM operations from business services, simplifying future migrations (e.g., from PostgreSQL to MongoDB or raw SQL).
- **Service Layer**: House business rules (`LeadService` and `LeadScoringService`), keeping controllers focused strictly on request parsing and HTTP responses.
- **Controller-Router Flow**: Separates API routing tables, payload validation logic (Zod), and control structures.

---

## 2. Lead Scoring Design & Math Clamping

The lead scoring system executes an exact weighted formula:
$$\text{Score} = 0.40 \times \text{BudgetFit} + 0.30 \times \text{Engagement} + 0.30 \times \text{SourceQuality}$$
To prevent floating-point anomalies and rounding discrepancies, intermediate scoring calculations are kept in double-precision float representations, and the final combined score is rounded to the nearest integer using `Math.round()` and clamped strictly between $0$ and $100$.
- **Budget Fit**: Leverages linear interpolation between boundary ranges ($2.5\text{M}$ to $5\text{M}$ and $20\text{M}$ to $30\text{M}$) using:
  $$\text{Score}_{[2.5\text{M}, 5\text{M})} = \frac{\text{Budget} - 2.5\text{M}}{5\text{M} - 2.5\text{M}} \times 100$$
- **Engagement**: Calculates day boundaries based on millisecond differences from `Date.now()`. It applies linear decay between $7$ and $60$ days:
  $$\text{Recency}_{[7, 60]} = 80 \times \frac{60 - \text{DaysElapsed}}{53}$$
  If a text message exists, a $+20$ boost is applied, and the total engagement score is capped at $100$.
- **Source Quality**: Standardizes values case-insensitively to prevent mapping failures due to user casing variants (e.g. "referral" vs "Referral").

---

## 3. Data Hygiene & Missing Data Handling

Robust validation protects the schema boundary using Zod preprocessing:
- If `budgetInr` is missing or contains non-numeric symbols (e.g. `"$10,000,000"` or `"abc"`), it is coerced to `null` and saved to the database. The scoring service maps `null` budget inputs to the designated `50` points "Invalid" score.
- For CSV imports, a header normalizer aligns varied column names (e.g., `"Budget (INR)"`, `"BudgetInr"`, or `"Price"`) to the standard `budgetInr` schema.
- CSV rows containing critical malformed structures (such as invalid emails or empty names) are safely skipped. Their exact row indexes and error logs are collected and returned in the bulk import report.

---

## 4. Testing & Verification Strategy

The test suite combines:
1. **Isolated Unit Tests**: Test mathematical scoring limits and decay ranges in isolation using varying dates, budgets, and sources.
2. **Integration Tests (Supertest)**: Test APIs (CRUD, filters, pagination, auth, and CSV upload). To bypass database latency and external dependencies during CI steps, the database client (`PrismaClient`) is mocked.

---

## 5. Tradeoffs & Future Improvements

### Tradeoffs
- **Prisma Client Mocking**: Mocking Prisma in tests ensures extremely fast test runs (under 30s) and runs without a database, but doesn't verify raw constraint checks (e.g. DB level unique indexes).
- **In-Memory CSV Stream**: Multer memory storage is used for CSV parsing, which is fast and serverless-friendly but consumes temporary RAM equal to the file size.

### Future Improvements
- **Database Indexing**: Add indexes on `leads.score` and `leads.createdAt` to optimize sorted/paginated queries.
- **Worker Threads**: For massive bulk imports ($>50,000$ rows), offload parsing to worker threads to keep the main event loop non-blocking.
