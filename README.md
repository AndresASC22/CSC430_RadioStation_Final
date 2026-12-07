# Waveform Radio — CSC430 Final Project

**Team Knicks in 5** · CSC430 — Software Project Management

Waveform Radio is a responsive educational radio-station website built with vanilla HTML, CSS, JavaScript, and a Node.js HTTP server. The final-project application uses **MySQL** for listener accounts, sessions, broadcast schedules, and host profiles. A separate **SQLite-based Lab 5 REST demonstration** is provided under [`lab5/`](lab5/README.md).

> **Educational demo:** Waveform Radio, its schedules, hosts, and announcements are illustrative. The selectable live streams are third-party broadcasts provided through iHeartRadio; they are not broadcasts operated by Waveform Radio and do not correspond to its sample schedule.

## Team

- **Franklin Shehu** — Product management, project coordination, UML diagrams, requirements and release planning
- **Louis Varveris** — Requirements documentation and version-control coordination
- **Andres Romero** — Frontend interface, GUI design, and responsive layout
- **Alexandru Voicu** — Backend development and application architecture
- **Mohammed Zabadneh** — Functional/nonfunctional requirements, testing, and quality assurance

## Features

### Listener-facing website

- **Radio station switcher:** Choose between 106.7 Lite FM and Z100 through iHeartRadio embeds. The selection is remembered in the browser. Playback is managed by the third-party player and may need to be started after switching.
- **Weekly broadcast calendar:** A responsive calendar displays recurring broadcast slots from the MySQL schedule. Visitors can change the displayed week and focus on a particular day. The calendar is *not* a historical or dated-event booking system.
- **Host profiles:** The “Our Hosts” section loads host names, roles, biographies, and optional images from MySQL. One host can be assigned to multiple shows.
- **Light/dark mode:** Shared theme styling across the homepage, account page, and admin dashboard; browser preference is retained locally.
- **Announcements:** Read sample station announcements.
- **Contact and song requests:** Submit a validated form; the main application saves submissions in a local `data/requests.json` file (not in MySQL). These requests are not transmitted to iHeartRadio.

### Accounts and administration

- **Listener accounts:** Registration, sign-in, sign-out, and session-based login using MySQL.
- **Role-based administration:** Only authorized administrators can access the management APIs and dashboard.
- **Manage Schedule:** Add, edit, and delete shows and weekly broadcast slots; overlapping slots are rejected.
- **Manage Hosts:** Add/edit host profiles (name, role, bio, optional HTTPS image URL) and delete profiles not assigned to shows. When saving a show with a new host name, the backend can create the corresponding host profile.
- **Registered Accounts:** View a limited list of user records without exposing password hashes or session tokens.

**Current limitation:** The public calendar represents Waveform Radio's fictional schedule. Selecting an iHeartRadio station does not filter or change that schedule. Announcement editing is not implemented in the main dashboard.

## Technology and requirements

- **Node.js 22 or later** (Node.js 24 recommended; the separate Lab 5 service needs Node.js 22.13+ for `node:sqlite`)
- **MySQL 8.0.16+** running locally, with permissions to create the application tables during setup
- npm (included with Node.js)
- A modern desktop or mobile web browser
- Internet access for third-party radio playback

Key npm dependencies include `mysql2`, `argon2`, and `dotenv`. The main website uses Node's built-in HTTP server rather than Express.

## Quick start (Windows)

Run the commands in the repository root, for example:

```cmd
cd C:\Users\amrom\CodeFolder\CSC430_RadioStation_Final
node -v
npm ci
copy .env.example .env
```

Configure `.env` with your local database credentials. **Never commit `.env`.** The template contains:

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

**Database setup is required before running the full website.** Follow [`README-MYSQL-SETUP.md`](README-MYSQL-SETUP.md) to create the tables, backfill hosts, and grant the application account access. MySQL needs to be running as a service; the MySQL command-line client does not need to remain open.

The main application stores contact requests in a local directory that may not exist in a fresh clone. Create it before submitting requests:

```cmd
if not exist data mkdir data
```

Start the main application:

```cmd
npm start
```

Open:

- **Homepage:** http://localhost:3000/
- **Listener login / registration:** http://localhost:3000/account.html
- **Admin dashboard:** http://localhost:3000/admin.html (requires an admin account)

Keep the Node.js terminal running while using the site. The main application uses port **3000** by default; the database connection defaults to MySQL port **3306**.

## Database model

| Table | Purpose |
| --- | --- |
| `users` | Listener and administrator accounts |
| `sessions` | Active authenticated sessions |
| `radio_shows` | Show titles, genre, and host associations |
| `broadcast_slots` | Weekly day/start/end slots linked to shows |
| `hosts` | Independent public host profiles and optional images |

The `hosts` migration adds `radio_shows.host_id` while retaining the older `radio_shows.host` text field for backward compatibility. The source SQL files are:

1. `database/01_accounts.sql`
2. `database/02_schedule.sql`
3. `database/03_hosts.sql`

Use the detailed setup instructions linked above; do not assume a Git clone contains existing database records. The optional `scripts/seed-schedule.js` can populate the demonstration schedule on a fresh database; review it before running to avoid unwanted duplicate demo content.

## Important API routes

| Method | Route | Purpose | Access |
| --- | --- | --- | --- |
| GET | `/api/content` | Public shows, host profiles, announcements | Public |
| POST | `/api/requests` | Validate/store contact and song requests | Public |
| POST | `/api/auth/register` | Create listener account | Public |
| POST | `/api/auth/login` | Log in | Public |
| POST | `/api/auth/logout` | Log out | Session-aware |
| GET | `/api/auth/me` | Check current login | Authenticated |
| GET | `/api/admin/users` | List recent registered accounts | Admin |
| GET, POST | `/api/admin/schedule` | List/create shows and slots | Admin |
| PUT, DELETE | `/api/admin/schedule/:id` | Update/delete a show | Admin |
| GET, POST | `/api/admin/hosts` | List/create host profiles | Admin |
| PUT, DELETE | `/api/admin/hosts/:id` | Update/delete host profiles | Admin |

The server validates authorization and same-origin requests for protected mutations. The admin interface is a frontend for these APIs, not a substitute for server-side permissions.

## Testing

With MySQL running and configured, run from the **repository root**:

```cmd
npm test
node --test tests/schedule.test.js
node --test tests/hosts.test.js
```

These test suites cover the main HTTP endpoints and validation of schedules and host profiles. The main API tests create a sample request record in the local JSON request store and connect to MySQL. The host/schedule validation tests alone do not prove that MySQL migrations succeeded.

For the standalone **Lab 5 SQLite integration tests**, run:

```cmd
node --test lab5/tests/integration.test.js
```

The Lab 5 tests use an isolated temporary SQLite database and do not require the main website to be running.

To exercise the separate authentication smoke-test script, first start the main website with `npm start` in **another terminal**:

```cmd
node scripts/smoke-auth.js
```

The smoke test creates a test listener account and does **not** remove it automatically.

### Recommended manual verification

- Switch between both live radio stations; note that playback depends on iHeartRadio and the browser.
- Change weeks and days in the schedule calendar, and check mobile layout.
- Toggle light/dark mode on the homepage, account page, and dashboard.
- Register and sign in as a listener; verify non-admin users cannot access admin features.
- Sign in as an admin, create/edit/delete a show, and confirm the public calendar reflects it after refresh.
- Add/edit a host biography and confirm the homepage card updates; confirm linked hosts cannot be deleted without reassignment.
- Submit a valid and an invalid contact request.

## Repository layout

```text
CSC430_RadioStation_Final/
├── server.js                    # Node.js HTTP server and public API
├── auth.js                      # Account and session endpoints
├── schedule.js                  # MySQL schedule services/admin routes
├── hosts.js                     # MySQL host profiles/admin routes
├── db.js                        # MySQL connection pool
├── .env.example                 # Safe environment template
├── database/
│   ├── 01_accounts.sql
│   ├── 02_schedule.sql
│   └── 03_hosts.sql
├── public/
│   ├── index.html, app.js, styles.css
│   ├── station-player.js, station-player.css
│   ├── schedule-calendar.js, schedule-calendar.css
│   ├── theme.js, theme.css
│   ├── account.html, account.js, auth.css
│   ├── admin.html, admin.js, admin-tabs.js, admin-tabs.css
│   ├── schedule-admin.js, schedule-admin.css
│   └── hosts-admin.js, hosts-admin.css
├── scripts/                    # Setup helpers, admin creation, seed, smoke test
├── tests/                      # Main API/schedule/host tests
├── lab5/                       # Separate SQLite web-service demonstration
├── README-MYSQL-SETUP.md
└── README.md
```

## Security and limitations

This is a **classroom prototype**, not a production-ready broadcaster or identity provider. Accounts use Argon2id password hashing and stored sessions, but public deployment would require additional controls, operational monitoring, secure hosting, privacy/data-retention procedures, and testing. Keep the database on a private network and do not put `.env`, real user records, or SQLite database files in Git.

The selected third-party live player is unrelated to the fictitious MySQL schedule. The main request form persists to local JSON; the independent Lab 5 demonstration uses SQLite for requests instead. Do not run the main app and Lab 5 web application on port 3000 simultaneously.

## Additional documentation

- [MySQL setup and account administration](README-MYSQL-SETUP.md)
- [Lab 5: standalone SQLite REST web service](lab5/README.md)

The original MVP was developed for the CSC430 midterm; the final project extends it with database-backed administration and a more interactive frontend.
