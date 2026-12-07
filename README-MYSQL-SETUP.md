# Waveform Radio — MySQL Setup and Administration

This guide sets up the **main Waveform Radio final-project website**. Unlike the independent [`lab5/`](lab5/README.md) demonstration, the main website uses **MySQL** for accounts, sessions, radio shows, weekly broadcast slots, and host profiles. The listener song-request form still saves submissions locally to JSON.

## Prerequisites

- Node.js **22+** (Node.js 24 recommended) and npm
- MySQL **8.0.16+** and an account with permission to create tables and grant privileges
- The Waveform Radio final-project repository

For Windows, ensure your **MySQL Server service** is running. A `mysql` command-line window does not need to stay open. In PowerShell, inspect services with `Get-Service *mysql*`; you can also use `services.msc`.

## 1. Install the Node.js dependencies

From the project root:

```cmd
npm ci
```

The checked-in `package-lock.json` supplies the dependency versions. The application includes `mysql2`, `argon2`, and `dotenv`.

## 2. Create the database schema

Open **MySQL Workbench** (or a MySQL client) as a database administrator and run the SQL scripts in the following order. **Back up any existing `radio_station_db` before migrating.**

### A. `database/01_accounts.sql`

Creates `radio_station_db`, `users`, and `sessions`. Execute the whole file, then verify:

```sql
USE radio_station_db;
SHOW TABLES;
DESCRIBE users;
DESCRIBE sessions;
```

### B. `database/02_schedule.sql`

Creates `radio_shows` and `broadcast_slots`. This file assumes you already selected the database, so run:

```sql
USE radio_station_db;
-- Execute the statements in database/02_schedule.sql here.
```

The `broadcast_slots` table uses `day_of_week` values **0 = Sunday** through **6 = Saturday**, with a start and end time on the same day.

### C. Create/grant the application database account

The main Node.js application should use a **limited MySQL account**, not `root`. The following commands are for the MySQL administrator and contain a placeholder password:

```sql
-- Run only if this database user does not already exist.
CREATE USER IF NOT EXISTS 'radio_app'@'127.0.0.1'
  IDENTIFIED BY 'REPLACE_WITH_A_LONG_UNIQUE_PASSWORD';

GRANT SELECT, INSERT, UPDATE, DELETE ON radio_station_db.users
  TO 'radio_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE ON radio_station_db.sessions
  TO 'radio_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE ON radio_station_db.radio_shows
  TO 'radio_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE ON radio_station_db.broadcast_slots
  TO 'radio_app'@'127.0.0.1';
```

**If `radio_app` already exists**, `CREATE USER IF NOT EXISTS` will not reset its password. Use the account's existing password in `.env`, or update it intentionally with `ALTER USER` and then update `.env` to match. Do not store real passwords in SQL files committed to Git.

### D. `database/03_hosts.sql`

**Run the host migration after the schedule tables exist and the `radio_app` account is created.** This file:

- Creates the `hosts` table with name, role, biography, and optional image URL.
- Backfills host records from distinct names in `radio_shows`.
- Sets the original sample biographies when applicable.
- Adds the nullable `radio_shows.host_id` column, index, and foreign key.
- Preserves the existing `radio_shows.host` text column for compatibility.
- Grants `radio_app` access to `hosts`.

The script contains a `USE radio_station_db;` statement and a `GRANT`, so execute it as a MySQL administrator. Its header recommends running once, even though several individual operations check whether schema objects already exist.

Check the results:

```sql
USE radio_station_db;
SHOW TABLES;
SELECT host_id, name, role FROM hosts ORDER BY name;
SELECT show_id, title, host, host_id FROM radio_shows;
SELECT COUNT(*) AS unlinked_shows FROM radio_shows WHERE host_id IS NULL;
```

For an existing database with scheduled shows, the migration should link matching host names. A fresh, empty database may have no shows or host profiles until you seed or create them.

## 3. Configure `.env`

In Windows Command Prompt, from the repository root:

```cmd
copy .env.example .env
```

Edit `.env` with your own database login. The template provides:

```ini
PORT=3000
NODE_ENV=development
APP_ORIGIN=http://localhost:3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=radio_station_db
DB_USER=radio_app
DB_PASSWORD=REPLACE_WITH_YOUR_LOCAL_DB_PASSWORD
```

**Never commit `.env`.** The `APP_ORIGIN` should match how you visit the site. When testing sign-in/admin POST requests, prefer `http://localhost:3000` rather than alternating between `localhost` and `127.0.0.1` in the browser.

## 4. Optionally seed sample radio shows

A new database may not contain any shows. The repository includes:

```cmd
node scripts/seed-schedule.js
```

Review the script and the current schedule before running it; do not repeatedly seed a populated database unless you intend to add the sample content again. If new shows are added after the host migration, the scheduling backend can create/link their host profiles.

## 5. Start the main application

Create the local JSON request directory if needed:

```cmd
if not exist data mkdir data
npm start
```

Visit:

- http://localhost:3000/ — Public homepage, third-party station switcher, recurring weekly calendar, host profiles
- http://localhost:3000/account.html — Listener registration/login
- http://localhost:3000/admin.html — Admin dashboard (authorization required)

Keep MySQL Server running in the background and `npm start` running in a terminal. The MySQL client can be closed.

## 6. Create and promote a website administrator

The MySQL login `radio_app` is **not** a website admin account. Website users live in the `users` table and register as listeners by default.

1. Register a listener at `http://localhost:3000/account.html`.
2. From your local project terminal, promote the intended account:

   ```cmd
   node scripts/create-admin.js admin@example.org
   ```

   Replace the example address with the email of an account you created.
3. Log out and sign in again; existing sessions are revoked by the promotion script.
4. Open `http://localhost:3000/admin.html`.

Do not promote unknown/demo users to administrator. There is no public admin registration option.

## 7. Admin capabilities and routes

| HTTP method | Route | Function |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register listener |
| `POST` | `/api/auth/login` | Create authenticated session |
| `POST` | `/api/auth/logout` | End session |
| `GET` | `/api/auth/me` | Read current session |
| `GET` | `/api/admin/users` | List up to 50 user records |
| `GET`, `POST` | `/api/admin/schedule` | List/create radio shows |
| `PUT`, `DELETE` | `/api/admin/schedule/:id` | Edit/delete show |
| `GET`, `POST` | `/api/admin/hosts` | List/create host profiles |
| `PUT`, `DELETE` | `/api/admin/hosts/:id` | Edit/delete host profile |

All `/api/admin/...` routes require an administrator session. Protected write operations also enforce same-origin requests; browser requests should use the configured `APP_ORIGIN` and the appropriate JSON `Content-Type` when sending a body.

**Host management behavior:** The homepage loads host profiles from the MySQL `hosts` table. A host may exist independently of shows. Updating a host's name also updates linked show name labels. Deleting a host assigned to one or more shows is blocked until the shows are reassigned or removed.

**Schedule behavior:** Shows and slots come from MySQL. The public weekly calendar displays recurring slots; it is not a dated booking calendar. The selectable iHeartRadio stream does not affect this fictional schedule.

## 8. Run automated tests

With the schema configured and MySQL running, run these commands from the repository root:

```cmd
npm test
node --test tests/schedule.test.js
node --test tests/hosts.test.js
```

- `npm test` runs `tests/api.test.js` and checks the homepage, `/api/content`, request validation/storage, and 404 behavior. It writes a test contact record to the local JSON request file.
- `tests/schedule.test.js` covers schedule validation, including invalid and overlapping time slots.
- `tests/hosts.test.js` covers host-profile validation rules; it is not a complete CRUD/database integration suite.

To run the authentication smoke test, start the server in a different terminal first:

```cmd
npm start
```

Then:

```cmd
node scripts/smoke-auth.js
```

The smoke test creates a local demo listener account and does not delete it. An `ECONNREFUSED` error usually means the Node.js server is not listening on the URL the script expects.

The **separate** Lab 5 tests can be run from the repository root without starting the main MySQL website:

```cmd
node --test lab5/tests/integration.test.js
```

Lab 5 uses a temporary SQLite database and does not exercise the main MySQL host-management API. See [`lab5/README.md`](lab5/README.md).

## 9. Troubleshooting

| Symptom | Check |
| --- | --- |
| `ECONNREFUSED` during smoke test | Run `npm start` in a separate terminal; verify `PORT` and `APP_ORIGIN`. |
| MySQL connection refused | Confirm MySQL Server service is running and `DB_HOST`/`DB_PORT` match. |
| MySQL access denied | Verify `DB_USER`, `DB_PASSWORD`, database name, account host (`127.0.0.1`), and grants. |
| `Table '...hosts' doesn't exist` | Execute `database/03_hosts.sql` with a MySQL administrator. |
| Unable to add/update a show | Check that migrations and table grants are complete and the browser session is admin. |
| `403` on an admin mutation | Verify admin login and same-origin URL (`APP_ORIGIN`). |
| Public content API fails | Verify MySQL connectivity and that `hosts`, `radio_shows`, and `broadcast_slots` exist. |
| `EADDRINUSE` on port 3000 | Stop another instance of the main app or Lab 5's web app. |
| Song request storage fails on fresh clone | Create the `data/` folder locally; the main app writes `data/requests.json`. |

## 10. Security notes and production limitations

The authentication layer uses Argon2id password hashing, randomly generated sessions with hashed tokens in MySQL, `HttpOnly` session cookies, same-origin mutation checks, and server-side role verification. SQL uses parameterized queries via `mysql2/promise`.

This is still a **student demonstration**. Before production deployment, add HTTPS, robust CSRF defenses, email verification/recovery, admin MFA, distributed rate limits, security monitoring, data retention procedures, database backups, and deployment hardening. Protect `.env` and keep MySQL inaccessible from the public internet.

## Other documentation

- [Project overview and feature list](README.md)
- [Lab 5 SQLite REST demonstration](lab5/README.md)
