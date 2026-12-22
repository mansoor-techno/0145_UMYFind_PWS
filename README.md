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
| REST API | Not yet |
| Gateway, Swagger UI, Postman | Not yet |
| Website | Not yet |
| Deployment | Not yet |

### Week of 21 Dec 2026

- Moved the database from MySQL to PostgreSQL with Sequelize, migrations and a seeder.
- Wrote version 2.0 of the SRS for the web version, with the use case diagram and ERD.
- Built the API and the website locally.

## Database setup

```bash
npm install
cp .env.example .env     # then fill in DATABASE_URL, JWT_SECRET and ADMIN_PASSWORD
npm run db:migrate
npm run db:seed
```
