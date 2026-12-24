# Sweety

Sweety is a blood glucose log built with React, Node.js, Express and PostgreSQL. Record up to four readings per day, compare daily and monthly statistics, and review trends over 7 or 30 days.

![Sweety dashboard with daily statistics, glucose trend and three readings](screenshots/overview.png)

[Sign in](screenshots/login.png) · [Add a reading](screenshots/editor.png) · [Monthly report](screenshots/report.png) · [Mobile layout](screenshots/mobile.png)

## Run the demo

Install **Node.js 24 LTS** with npm. Use a regular user account. PostgreSQL will refuse to run as root. Clone the repository or extract the project ZIP and open a terminal in the folder containing `package.json`.

```sh
git clone https://github.com/Itz-yesh/sweety.git
cd sweety
npm ci
npm run demo
```

If using the ZIP, skip the first two commands. Open **http://127.0.0.1:3000** after the server starts. Choose **Try demo account** or sign in with `maya@example.test` and `SweetyDemo42!`. Use only fictional data in this shared demo account. Create a separate account to try an empty log.

The demo builds React, starts a real PostgreSQL 17 instance on loopback port 55432 using the embedded-postgres package, creates the tables, seeds the account and serves the API and UI together. It ignores DATABASE_URL so the demo cannot seed your external database. No database installation, .env file or cloud account is needed. The embedded binaries support common platforms including Windows x64, macOS arm64/x64 and Linux x64. Allow npm installation scripts. If your platform cannot run the packaged server, use an existing database as described below.

Stop with Ctrl+C. Run `npm run demo` again to restart. Data and a generated database password persist in the ignored .local directory. The seed creates 62 days of sample data relative to the first run and leaves an existing account unchanged on later runs.

## Develop locally

Stop the demo before starting the separate processes. Run commands from the repository root after `npm ci`.

1. In terminal 1 run `npm run db` and leave it running. Wait for “Sweety PostgreSQL ready”.
2. In terminal 2 run `npm run migrate`, then optionally `npm run seed`, then `npm run server`. Express listens on port 3000 with file watching.
3. In terminal 3 run `npm run client` and open the Vite URL, typically http://localhost:5173. Vite proxies /api to Express.

For a single server with an already running database and schema, run `npm run build` followed by `npm start`.

### Use your own PostgreSQL server

Skip terminal 1. On PostgreSQL 15 or later, create an empty database owned by a role with permission to create tables. For example, run `createdb sweety` with your PostgreSQL role. Copy `.env.example` to `.env` in the project root and set DATABASE_URL to your connection URI. Then follow steps 2 and 3. The migration runs [schema.sql](server/schema.sql) and is safe to repeat against the same schema.

| Variable | Default | Purpose |
| --- | --- | --- |
| DATABASE_URL | empty | External PostgreSQL connection URI, otherwise use the local cluster |
| PORT | 3000 | Express port and Vite proxy destination |
| HOST | 127.0.0.1 | Express bind address |
| NODE_ENV | development | Set to production when serving through HTTPS to require Secure cookies |

## Tests

With a **development** database running and migrated, run `npm test`. The demo can stay open while testing with the default local database. The Node test runner and Supertest exercise Express against PostgreSQL. Tests create temporary users with unique addresses and remove them afterward. They cover password hashing, sessions, validation, concurrent writes, account isolation, edits and deletion, leap-year reports, pagination and trend boundaries.

For a quick manual check, use the seeded account, enter an After dinner reading and verify that the daily count reaches four. Try a fifth reading, edit the dinner value, check the reports, then delete the dinner reading.

## API

All routes use the /api prefix. Send JSON and keep the session cookie. Registration signs the user in automatically. Passwords use bcrypt with cost 12. PostgreSQL stores a digest of each random session token, and the HttpOnly cookie expires after seven days.

| Method and path | Description |
| --- | --- |
| POST /register | name, email, password |
| POST /login | email, password |
| GET /me | Signed-in name and email |
| POST /logout | Send an empty JSON object to revoke the session |
| GET /readings?page=1&limit=20 | Newest dates first, with items and hasMore |
| POST /readings | Create a reading, e.g. `{"date":"2024-03-15","slot":2,"value":115}` |
| PUT /readings/:id | Replace a reading using the same fields |
| DELETE /readings/:id | Remove a reading |
| GET /reports?date=2024-03-15&period=daily | Use daily, mtd or monthly |
| GET /trend?date=2024-03-15 | Daily averages for up to 30 days ending on the selected date |

## Notes

- The brief names MERN and explicitly requires PostgreSQL. Sweety uses PostgreSQL as its only database.
- Dates are calendar days in UTC. Both the API and browser use UTC for today. Slot numbers are 0 for Morning (fasting), 1 for After breakfast, 2 for After lunch and 3 for After dinner. The database limits slots to those four and enforces uniqueness per user, date and slot, even during simultaneous saves.
- Values are whole numbers from 40 to 600 mg/dl inclusive. A report averages all readings in its range, rounded to one decimal. Empty reports show a count of zero and no invented measurements. The chart plots daily averages and leaves missing days blank.
- Daily uses the selected date. Month-to-date starts on the first and includes that date. Previous month means the entire calendar month immediately before the selected month.
- This is an assessment demo for synthetic data. Before handling real health records, I would add patient time zones, login rate limits, account recovery, audit logs, encrypted backups, a privacy review and automated browser accessibility checks.
