# UMYFind Web

Campus lost and found for Universitas Muhammadiyah Yogyakarta: a REST API, a gateway and a website. Students report lost and found items, search them and claim what is theirs. An admin checks the proof before the item is handed over.

| | |
| --- | --- |
| Student | Mohammed Mansoor Abdullah Abdo, NIM 20240140145 |
| Course | Web Service Development 2026 |
| Website | <https://0145-umy-find-pws.vercel.app> |
| Swagger UI | <https://0145-umy-find-pws.vercel.app/api-docs> |
| Postman | [postman/UMYFind.postman_collection.json](postman/UMYFind.postman_collection.json) |

## Technology

Node.js 20, Express, PostgreSQL, Sequelize, JWT, bcrypt, Multer, Swagger, Jest and Supertest. The website uses React and Vite.

## Features

| Feature | Create | Read | Update | Delete | Search | Who |
| --- | --- | --- | --- | --- | --- | --- |
| Item reports | yes | yes | yes | yes | text, type, category, status, dates | Student, Admin |
| Ownership claims | yes | yes | edit, review | yes | text, status | Student, Admin |
| Saved items with notes | yes | yes | yes | yes | text | Student |
| Categories with custom fields | yes | yes | yes | yes | name | Admin |
| Students | yes | yes | yes | yes | text, active | Admin |

**Fill with AI:** the student adds a photo and Google Gemini suggests the title, category and description. The student checks them before posting. It is optional and needs `GEMINI_API_KEY`; without it the rest of the system works as usual.

**Admin assistant:** a chat window for the admin that looks up reports, claims, students and categories and prepares one change at a time. It never changes data itself: the admin confirms every change, which then goes through the normal endpoint. NIM, email, phone, proof and photos are not sent to Google.

**Camera:** photos for reports and proof can be taken with the phone or laptop camera. The browser allows this on HTTPS and on localhost.

Also: register, login, refresh and logout, roles, profile and password, report status, dashboard.

## Structure

```
gateway/       entry point: rate limit, JWT check, routing
src/routes/        addresses and access rules
src/controllers/   read the request, send the response
src/services/      business rules
src/repositories/  database queries
src/models/        Sequelize models and relations
src/middleware/    auth, role, upload, errors
migrations/  seeders/  tests/  web/  postman/
api/           entry point for Vercel
```

## Run it

On Windows keep the project in a short folder such as `C:\projects\0145_UMYFind_PWS`; the test database does not start from very long paths.

```bash
npm install
cp .env.example .env     # then fill in DATABASE_URL, JWT_SECRET and ADMIN_PASSWORD
npm run db:migrate
npm run db:seed
npm run build            # builds the website
npm start                # API on port 3000
npm run start:gateway    # in a second terminal: http://localhost:4000
```

Open http://localhost:4000. The admin is `admin@umyfind.ac.id` with the `ADMIN_PASSWORD` you chose. Students register on the website.

## Test

`npm test` starts a temporary PostgreSQL server, runs the real migrations and removes it afterwards. It never touches the database in `.env`. `npm run test:coverage` adds a coverage report.

## Deploy to Vercel

1. In Vercel choose **Add New > Project** and import this repository. `vercel.json` holds the build settings.
2. Add the environment variables `DATABASE_URL`, `JWT_SECRET`, `ACCESS_TOKEN_TTL=15m`, `REFRESH_TOKEN_DAYS=7` and `TRUST_PROXY=1`. Add `GEMINI_API_KEY` for "Fill with AI" and the admin assistant.
3. Deploy, then check `/api/health`, `/api-docs` and the website.

The website, the gateway and the API run in one project. The rate limiters count in memory for each running copy, so the limits are approximate there.

## API

All 42 endpoints are described at `/api-docs`. Every response has the same shape:

```json
{ "success": true, "message": "OK", "data": {} }
{ "success": false, "message": "Please check the form", "errors": { "email": "Email is required" } }
```

| Status | Meaning |
| --- | --- |
| 200, 201 | Done, created |
| 400 | Validation failed |
| 401, 403 | Not logged in, not allowed |
| 404 | Not found |
| 409 | Conflict, for example a duplicate email |
| 413, 429 | Upload too large, too many requests |
| 422, 503 | The AI found no item, or the AI helper is not available |

## Weekly progress

### Week of 21 Dec 2026

- Moved the API from MySQL to PostgreSQL with Sequelize, migrations and a seeder.
- Split the code into routes, controllers, services, repositories and models.
- Added saved items to the API, the gateway, Swagger, Postman and automated tests.
- Built the website for students and admins.
- Connected the project to PostgreSQL on Neon and tested the main flows there.
- Deployed the website, the gateway and the API to Vercel, in the same region as the database (Singapore).
- Added "Fill with AI" to the report form.
- Added taking photos with the camera, and a chat assistant for the admin.
- Wrote the SRS for the web version, with the use case diagram and ERD.
