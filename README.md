# UMYFind Web

Campus lost and found for Universitas Muhammadiyah Yogyakarta: a REST API, a gateway and a website. Students report lost and found items, search them and claim what is theirs. An admin checks the proof before the item is handed over.

| | |
| --- | --- |
| Student | Mohammed Mansoor Abdullah Abdo, NIM 20240140145 |
| Course | Web Service Development 2026 |

## Technology

Node.js 20, Express, PostgreSQL, Sequelize, JWT, bcrypt, Multer, Swagger, Jest and Supertest. The website uses React and Vite.

## Progress

The system runs on my computer. I am adding it to this repository part by part.

| Part | In this repository |
| --- | --- |
| Database: models, migrations, seed | Yes |
| REST API with automated tests | Yes |
| Gateway, Swagger UI, Postman | Not yet |
| Website | Not yet |
| Deployment | Not yet |

### Week of 21 Dec 2026

- Moved the database from MySQL to PostgreSQL with Sequelize, migrations and a seeder.
- Wrote version 2.0 of the SRS for the web version, with the use case diagram and ERD.
- Built the API and the website locally.
- Added the API to this repository: login and tokens, students, categories, reports, claims, saved items, dashboard.

## Setup

```bash
npm install
cp .env.example .env     # then fill in DATABASE_URL, JWT_SECRET and ADMIN_PASSWORD
npm run db:migrate
npm run db:seed
npm start                # API on http://localhost:3000, check /api/health
```

On Windows keep the project in a short folder such as `C:\projects\0145_UMYFind_PWS`; the test database does not start from very long paths.

## Test

`npm test` starts a temporary PostgreSQL server, runs the real migrations and removes it afterwards. It never touches the database in `.env`.

## API

| Address | Purpose | Who |
| --- | --- | --- |
| `/api/auth` | Register, login, refresh, logout, current user | Everyone |
| `/api/users` | Own profile and password; manage students | Everyone; Admin |
| `/api/categories` | Read; create, edit, delete | Everyone; Admin |
| `/api/reports` | Lost and found reports, search, status | Student, Admin |
| `/api/claims` | Ownership claims and their review | Student, Admin |
| `/api/saved-items` | Saved reports with a note | Student |
| `/api/admin/stats` | Dashboard counters | Admin |

Protected addresses need the header `Authorization: Bearer <access token>`. Every response has the same shape:

```json
{ "success": true, "message": "OK", "data": {} }
{ "success": false, "message": "Please check the form", "errors": { "email": "Email is required" } }
```
