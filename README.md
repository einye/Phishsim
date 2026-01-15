PhishLab — Backend (README)

This Readme covers:

how to run the app (Docker & local)

environment variables

key routes (what they do + example requests)

demo safety & design notes

quick troubleshooting checklist

Quick start (Docker — recommended)

Build & run:

docker compose down
docker compose up --build


Open MailHog UI (captured emails): http://localhost:8025

Admin UI (read-only): http://localhost:3000/admin

Health: http://localhost:3000/

Quick start (local / node)

Install deps:

npm ci


Start:

npm start


Ensure .env is present (see example below). If you change env, restart the process.

.env (example)
PORT=3000
NODE_ENV=development
APP_BASE_URL=http://localhost:3000

DATABASE_FILE=./data/db.sqlite

SMTP_HOST=mailhog
SMTP_PORT=1025
SMTP_SECURE=false

ALLOWED_EMAIL_DOMAINS=example.com, internal.test

HASH_ALGO=sha256

APP_BASE_URL used to build links in mails.

Key files (backend)

src/server.js — bootstraps migrations and server

src/app.js — Express app, view engine, routes wiring

src/routes/demo.js — create demo token (Demo Campaign)

src/routes/targets.js — create target/token for a specified campaign

src/routes/track.js — tracking endpoints: /open, /click, /form, /submit

src/routes/campaigns.js — list campaigns and stats

src/routes/export.js — CSV export of campaign metrics

src/routes/admin.js — admin pages (read-only + lifecycle POSTs)

src/repos/* — DB helpers

src/services/mailer.js — sendPhishMail({to, token, campaign})

src/views/*.hbs — server-rendered UI templates

docker/Dockerfile, docker-compose.yml — dev docker environment

How it works (short)

POST /api/demo/token → creates a target and token for the Demo Campaign (isolated). Sends an email with a /track/click/:token link.

/track/click/:token records a click then redirects to /track/form/:token.

/track/form/:token shows a login form for that token (demo mode pre-fills email).

POST /track/submit/:token logs plaintext only to console/UI (DEMO), stores only hashed metadata in DB, inserts submitted event, then redirects to /education.

Admin-side endpoints show metrics derived from events (opens, clicks, form_views, submissions) and allow lifecycle changes (activate/complete).

CSV export available at GET /api/campaigns/:id/export.csv.

Important endpoints & examples

Use PowerShell-friendly examples (Windows devs) or bash/curl examples (macOS/Linux).

Demo token (Specifically for Demo Campaign, see below for additionally created campaigns.)

PowerShell:

Invoke-RestMethod -Method POST -Uri http://localhost:3000/api/demo/token `
  -ContentType "application/json" `
  -Body '{"email":"student@example.com","first_name":"Jane"}'


bash/curl:

curl -X POST http://localhost:3000/api/demo/token \
  -H "Content-Type: application/json" \
  -d '{"email":"student@example.com","first_name":"Jane"}'


Response:

{ "token": "abcd...", "link": "http://localhost:3000/track/click/abcd..." }


Mail link points to /track/click/:token (records click then redirects to form).

Create a campaign (HTTP API)

Create new campaign via API (so targets/tokens can be attached to it):
PowerShell:

Invoke-RestMethod -Method POST -Uri http://localhost:3000/api/campaigns `
  -ContentType "application/json" -Body '{"name":"Class Campaign A","from_name":"Instructor"}'


Response: campaign object with id.

Activate / Complete (lifecycle)

Activate a campaign(Can alos be done in admin UI: http://localhost:3000/admin):

Invoke-RestMethod -Method POST http://localhost:3000/api/campaigns/2/activate


Complete a campaign(can also be done in admin UI: http://localhost:3000/admin):

Invoke-RestMethod -Method POST http://localhost:3000/api/campaigns/2/complete


Only active campaigns collect events. draft / completed will return the “campaign inactive” page for tracking routes.

Create target + token for a specific campaign (non-demo)

PowerShell:

Invoke-RestMethod -Method POST -Uri http://localhost:3000/api/campaigns/2/targets `
  -ContentType "application/json" -Body '{"email":"student2@example.com","first_name":"Alex"}'


Response includes token and the mail is sent via MailHog.

Tracking routes (read-only)

GET /track/open/:token — tracking pixel (counts open, pipeline is correct, but some clients block images, doesn't stop flow.Feature/Bug :)

GET /track/click/:token — counts click, redirects to /track/form/:token

GET /track/form/:token — renders phishing form

POST /track/submit/:token — submits credentials (demo: plaintext to console/UI only; DB stores hashed metadata)

Test open directly (recommended for teaching because MailHog/email clients can block images):

http://localhost:3000/track/open/<TOKEN>

Admin & stats

Admin UI (read-only): GET /admin and GET /admin/campaigns/:id

Campaign list API: GET /api/campaigns

Campaign stats API: GET /api/campaigns/:id/stats

CSV export: GET /api/campaigns/:id/export.csv

Example stats JSON:

{
  "campaign": {...},
  "targets": 3,
  "metrics": { "opens": 1, "clicks": 2, "form_views": 1, "submissions": 1 },
  "rates": { "open_to_submit": 1.0, "form_to_submit": 1.0 }
}

Bulk Target Creation (Frontend Integration)

The backend supports creating one or many targets in a single request.

Endpoint
POST /api/campaigns/:id/targets

Request body

The request body may be either a single target object or an array of target objects.

Single target
{
  "email": "student@example.com",
  "first_name": "Jane",
  "last_name": "Student"
}

Multiple targets (bulk)
[
  { "email": "student1@example.com", "first_name": "Jane" },
  { "email": "student2@example.com", "first_name": "Alex" }
]


Each target results in:

a new target record

a unique tracking token

a phishing email sent for that token

Response

The API returns per-target results to allow the frontend to display partial success:

{
  "results": [
    { "ok": true, "email": "student1@example.com", "token": "abcd..." },
    { "ok": false, "email": "student2@example.com", "error": "email required" }
  ]
}


HTTP status code is 207 Multi-Status when some targets succeed and others fail.

Frontend considerations. (Reccommendations, optional implementation)

The backend does not enforce batch size limits by default.

Frontend should limit how many targets can be submitted at once (e.g. 10–20).

Duplicate emails are allowed and will create separate targets and tokens.

Submitting the same bulk request multiple times will resend emails.

The frontend should:

disable the submit button after click

show per-email success/failure feedback

avoid automatic retries without user confirmation

NOTE:

If this endpoint is ever exposed beyond controlled demos, consider adding:

batch size limits

rate limiting

email deduplication

background mail processing

Demo safety & behavior (must-read)

Plaintext credentials are never persisted. Demo mode shows plaintext only in the UI/console and stores only hashed metadata (salt+hash).

Email sending is captured by MailHog in the default configuration (safe dev).

CSV export includes only metrics and campaign metadata — no emails, tokens, IPs, or credentials.

Recommended demo flow

Start server and MailHog.

Create campaign (or use Demo Campaign).

Activate campaign (if not demo or to demonstrate lifecycle).

Use demo route or campaign-target route to create tokens.

Open MailHog, click link — observe click → redirect → form.

Submit form (console logs plaintext; DB stores hash).

Show Admin UI & CSV export.

Complete campaign when finished.

Note: opens can be undercounted (image blocking); show open by visiting /track/open/<TOKEN> directly.

Troubleshooting (common gotchas, fixed but just incase you run into them)

No buttons in Admin UI: ensure the eq helper is registered (exphbs.registerHelper('eq', (a,b)=>a===b);) and that campaign.status is normalized (lowercased & trimmed) in route handler before rendering.

"Campaign inactive" when you expect active: confirm you generated the token with the correct flow:

demo tokens: POST /api/demo/token → Demo Campaign

campaign tokens: POST /api/campaigns/:id/targets → campaign :id

ensure you activated the correct campaign POST /api/campaigns/:id/activate

Mail clients or MailHog may not auto-load images — test by directly visiting /track/open/<TOKEN>.

Helper missing (json): the app pre-stringifies fields for education.hbs and renders {{fields}}. If you register helpers, use the same Handlebars instance imported as handlebars.

Stale Docker code: if changes don't appear, rebuild without cache:

docker compose build --no-cache
docker compose up --build


Two campaigns active: acceptable — campaigns are isolated by campaign_id. If you require only one active campaign, implement a rule in lifecycle routes to deactivate others.

DB & reset

DB file (default): ./data/db.sqlite

To start fresh: stop containers, remove ./data/db.sqlite, then restart. (This is the simplest “reset” for classroom reuse.)

There is no persisted plaintext in DB (by design).

Developer notes (for front-end devs)

Views are server-rendered Handlebars in src/views. No front-end framework required.

Admin UI is intentionally minimal and read-only (no auth). If you add auth later, protect admin routes accordingly.

sendPhishMail({ to, token, campaign }) is the single entrypoint for sending campaign-aware mails.

The /track/* routes implement standard tracking semantics — click -> redirect -> form -> submit.

Example quick test (PowerShell)

Demo token:

$response = Invoke-RestMethod -Method POST -Uri http://localhost:3000/api/demo/token `
  -ContentType "application/json" -Body '{"email":"student@example.com"}'
$response.link


Click link in MailHog, submit form (or test open directly):

Invoke-RestMethod http://localhost:3000/track/open/<TOKEN>


View campaign stats:

Invoke-RestMethod http://localhost:3000/api/campaigns/1/stats | ConvertTo-Json -Depth 5

That's it!! :)

PhishLab is an educational simulation. Do NOT use it to target real users outside controlled, consented classroom exercises. Never persist real credentials. The system intentionally isolates demo workflows and prevents plaintext persistence.