# Case Lifecycle Management API

A RESTful API for managing living placement cases, built with NestJS, TypeORM, and PostgreSQL. Tracks cases from intake through placement, with touchpoints, audit trails, and metrics.

## Prerequisites

- **Node.js** >= 20
- **npm** >= 10
- **PostgreSQL** >= 14
- **Docker** (optional, for containerised deployment)

## Tech Stack

| Layer      | Technology                    |
| ---------- | ----------------------------- |
| Framework  | NestJS 11                     |
| Language   | TypeScript 5                  |
| Database   | PostgreSQL + TypeORM          |
| Auth       | JWT (access + refresh tokens) |
| Validation | class-validator / Joi         |
| Docs       | Swagger (OpenAPI)             |
| Email      | @nestjs-modules/mailer (EJS)  |
| Testing    | Jest + @nestjs/testing        |

## Project Structure

```
src/
├── auths/            # Authentication (login, tokens, password reset)
├── cases/
│   ├── controllers/  # cases.controller, metrics.controller
│   ├── dtos/         # Request validation DTOs
│   ├── entities/     # Case, Touchpoint, AuditEvent
│   ├── enums/        # CaseStatus, Priority, TargetType, TouchpointType, AuditEventType
│   └── providers/    # Business logic & unit tests
├── common/           # Shared decorators, interceptors, pagination, error handler
├── config/           # App, database, JWT, mail configuration
├── mails/            # Email service & templates
├── seed/             # Auto-seeder (runs on empty DB)
└── users/            # User CRUD & profile management
```

## Environment Variables

Create a `.env` file in the project root:

```env
# App
PORT=5621
APP_BASE_URL=http://localhost:5621

# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=your_password
DATABASE_NAME=case_api
DATABASE_SYNC=true
DATABASE_AUTOLOAD=true

# JWT
JWT_SECRET=your_jwt_secret
JWT_SECRET_RESET_PASSWORD=your_reset_secret
JWT_TOKEN_AUDIENCE=localhost
JWT_TOKEN_ISSUER=localhost
JWT_ACCESS_TOKEN_TTL=3600
JWT_REFRESH_TOKEN_TTL=86400

# Mail (SMTP)
MAIL_HOST=smtp.example.com
SMTP_USERNAME=your_email
SMTP_PASSWORD=your_password
SMTP_FROM_EMAIL=no-reply@example.com
SMTP_FROM_NAME=Case API
```

## Installation

```bash
npm install
```

## Running the App

```bash
# Development (watch mode)
npm run start:dev

# Production build
npm run build
npm run start:prod
```

The API starts on the port defined by `PORT` (default `5621`).

## Database Seeding

On startup the seed module checks if the `case` table is empty. If so, it automatically inserts **12 cases** (across all statuses) and **23 touchpoints**. No manual action required.

## API Documentation

Swagger UI is available at:

```
http://localhost:5621/api
```

## API Endpoints

### Auth

| Method | Endpoint                 | Description               |
| ------ | ------------------------ | ------------------------- |
| POST   | `/auths/login`           | Login (returns tokens)    |
| POST   | `/auths/refresh`         | Refresh access token      |
| POST   | `/auths/forgot-password` | Send password reset email |
| POST   | `/auths/reset-password`  | Reset password with token |
| PATCH  | `/auths/change-password` | Change current password   |

### Users

| Method | Endpoint                     | Auth   | Description         |
| ------ | ---------------------------- | ------ | ------------------- |
| POST   | `/users/sign-up`             | None   | Register a new user |
| PUT    | `/users/update-user/current` | Bearer | Update profile      |

### Cases

| Method | Endpoint                 | Description                                    |
| ------ | ------------------------ | ---------------------------------------------- |
| POST   | `/cases`                 | Create a new case                              |
| GET    | `/cases`                 | List cases (filter, search, paginate)          |
| GET    | `/cases/:id`             | Get case detail with touchpoints & audit trail |
| PATCH  | `/cases/:id/status`      | Update case status (validated transitions)     |
| POST   | `/cases/:id/touchpoints` | Add a touchpoint to a case                     |

#### Query Parameters for `GET /cases`

| Param         | Type   | Description                     |
| ------------- | ------ | ------------------------------- |
| `status`      | enum   | Filter by CaseStatus            |
| `priority`    | enum   | Filter by Priority              |
| `target_type` | enum   | Filter by TargetType (AL / IL)  |
| `search`      | string | Search by resident name (ILIKE) |
| `page`        | number | Page number (default 1)         |
| `limit`       | number | Items per page (default 10)     |

Default sort: `updated_at DESC`

### Metrics

| Method | Endpoint   | Description                                                   |
| ------ | ---------- | ------------------------------------------------------------- |
| GET    | `/metrics` | Case count by status, average open case age, stale cases list |

### Status Transition Rules

```
NEW → IN_REVIEW
IN_REVIEW → WAITLISTED | OPTIONS_SENT | CLOSED_LOST
WAITLISTED → OPTIONS_SENT | CLOSED_LOST
OPTIONS_SENT → TOUR_SCHEDULED | CLOSED_LOST
TOUR_SCHEDULED → PLACED | CLOSED_LOST
PLACED → (terminal)
CLOSED_LOST → (terminal)
```

Invalid transitions return `400 Bad Request` with an explanation of allowed transitions.

### Aging Logic

- **Open case age** = `now - created_at`
- **Closed case age** = `closed_at - created_at`

Cases in terminal states (`PLACED`, `CLOSED_LOST`) are excluded from open-case metrics.

## Data Model

### Case

| Field             | Type      | Notes                            |
| ----------------- | --------- | -------------------------------- |
| `id`              | int (PK)  | Auto-generated                   |
| `resident_name`   | varchar   | Required                         |
| `source_facility` | varchar   | Default `''`                     |
| `target_type`     | enum      | `AL` / `IL`                      |
| `target_name`     | varchar   | Default `''`                     |
| `status`          | enum      | Default `NEW`                    |
| `priority`        | enum      | `LOW` / `MEDIUM` / `HIGH`        |
| `notes`           | text      | Default `''`                     |
| `closed_at`       | timestamp | Set on `PLACED` or `CLOSED_LOST` |
| `created_at`      | timestamp | Auto-set                         |
| `updated_at`      | timestamp | Auto-updated                     |

### Touchpoint (immutable)

| Field        | Type      | Notes                                      |
| ------------ | --------- | ------------------------------------------ |
| `id`         | int (PK)  | Auto-generated                             |
| `case_id`    | int (FK)  | `onDelete: RESTRICT`                       |
| `type`       | enum      | `CALL` / `EMAIL` / `TEXT` / `TOUR` / `DOC` |
| `summary`    | text      | Default `''`                               |
| `created_at` | timestamp | Auto-set                                   |

### AuditEvent (immutable)

| Field        | Type      | Notes                                        |
| ------------ | --------- | -------------------------------------------- |
| `id`         | int (PK)  | Auto-generated                               |
| `case_id`    | int (FK)  | `onDelete: RESTRICT`                         |
| `event_type` | enum      | `CASE_CREATED`, `CASE_STATUS_UPDATED`, etc.  |
| `meta_data`  | jsonb     | Contextual data (from/to status, changed_by) |
| `created_at` | timestamp | Auto-set                                     |

Touchpoint and AuditEvent records cannot be updated or deleted (enforced at entity level).

## Testing

```bash
# Run all unit tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:cov
```

### Test Coverage

- **Status transition validation** — invalid transitions rejected, terminal states enforced
- **Audit metadata** — `from_status`, `to_status`, `changed_by`, `reason` verified
- **Metrics aging logic** — open vs closed case age, 14-day stale threshold, terminal exclusion

## Docker

```bash
# Build
docker build -t case-api .

# Run
docker run -p 5621:5621 --env-file .env case-api
```

## Migrations

```bash
# Generate a migration
npm run migration:generate --name=MigrationName

# Run pending migrations
npm run migration:run
```

## License

This project is UNLICENSED.
