Some files
Src/server.js – bootstraps migrations then starts
src/app.js (updated — view engine, routes)
src/repos/tokenRepo.js (create demo campaign/target/token)
src/services/hash.js (hashing helper — stores salt + hash only)
src/services/mailer.js (nodemailer -> MailHog)
src/routes/demo.js (API to generate demo token)
src/routes/track.js (open, click, submit)
src/views/education.hbs (simple demo UI)

Run:
Docker-compose –build

Generate demo token:
Invoke-RestMethod `
  -Method POST `
  -Uri http://localhost:3000/api/demo/token `
  -ContentType "application/json" `
  -Body '{"email":"student@example.com","first_name":"Jane","last_name":"Student"}'
Returns token and link.

Simulate form submission: (Obsolete, I’ve added the actual form, see below)
Invoke-RestMethod `
  -Method POST `
  -Uri http://localhost:3000/track/submit/3a0f936156b5f0e0149170c1d8827be1`
  -ContentType "application/x-www-form-urlencoded" `
  -Body @{
    username = "jane"
    password = "Hunter2"
  } `
  -MaximumRedirection 0 `
  -ErrorAction SilentlyContinue



Open phishing form(REPLACED THE ABOVE):
http://localhost:3000/track/form/<TOKEN GENERATED>
On submission, console logs will have plaintext but DB stores hash+metadata for safety, redirects to education page

Education page:
http://localhost:3000/education

Some API endpoints (src/routes/campaigns.js)
1.	List campaigns
GET /api/campaigns
Command:
Invoke-RestMethod http://localhost:3000/api/campaigns
Response(Powershell automatically consumes json,but it’s in json add “| ConvertTo-Json -Depth 5” to command reformat):
id name          status created_at
-- ----          ------ ----------
 1 Demo Campaign draft  2026-01-09 21:37:15
 1 Demo Campaign draft  2026-01-09 21:37:15	
2.	Campaign statistics
GET /api/campaigns/:id/stats
Command:
Invoke-RestMethod http://localhost:3000/api/campaigns/1/stats | ConvertTo-Json -Depth 5
Response:
{
  "campaign": {
    "id": 1,
    "name": "Demo Campaign",
    "status": "draft",
    "created_at": "2026-01-09 21:37:15"
  },
  "targets": 5,
  "metrics": {
    "opens": 4,
    "clicks": 0,
    "form_views": 8,
    "submissions": 36,
    "unique_targets_interacted": 5
  },
  "rates": {
    "open_to_submit": 9,
    "form_to_submit": 4.5
  }
}
Metrics returned
•	total targets
•	opens
•	clicks
•	form views
•	submissions
•	unique targets interacted
•	conversion rates (open → submit, form → submit)

Branded phishing form (HTML):
src/views/login.hbs

Invalid token page:
src/views/invalid-token.hbs

CSV export (metrics only)
Endpoint:
GET /api/campaigns/:id/export.csv
Exports:
•	campaign metadata
•	totals (opens, clicks, form_views, submissions)
•	conversion rates

Admin UI (read-only)
Route:
GET /admin
GET /admin/campaigns/:id
Shows:
•	Campaign list
•	Status
•	Metrics
•	CSV download link
•	Demo mode banner

Visit:

http://localhost:3000/admin

Lifecycle API
src/routes/campaignLifecycle.js

CSV export route
src/routes/export.js

Admin routes
src/routes/admin.js

Admin views
src/views/admin-index.hbs
src/views/admin-campaign.hbs

Invalidate inactive campaigns visually
src/views/campaign-inactive.hbs

JUST SOME HOUSEKEEPING YOU CAN SKIP.

Rate-limit service (core logic)
src/services/rateLimiter.js

Friendly block page
src/views/rate-limited.hbs

What we are limiting (and why)
Token-based limits (most important)
Route	            Limit	                    Why
/track/open/:token	    20 / hour	      Prevent pixel spam
/track/click/:token	    20 / hour	    Prevent automation
/track/form/:token	    10 / hour	    Prevent probing
/track/submit/:token	3 / hour	    Prevent brute forcing
These limits are per token, not global.

IP-based limits (secondary safety)
Route	                Limit
/track/submit/:token	5 / hour / IP
/api/demo/token	        5 / hour / IP

Rate limits & demo safety guards 
Because PhishLab is an educational simulator, not a real phishing kit, safety controls are a feature, not a limitation.
Think of these guards as answering:
“How do we prevent accidental misuse while still demonstrating real attacker behavior?”
A. What risks we are guarding against
Even in a classroom setting, without safeguards the system could:
•	Spam large numbers of emails unintentionally
•	Be used outside the demo context
•	Be abused by students experimenting beyond scope
•	Accumulate sensitive-looking data unintentionally
•	Create “this feels like a real phishing kit” concerns
B. Categories of safety controls we should add
Request rate limiting (per token & per IP)
Purpose:
Prevent automation or abuse while keeping flows realistic.
enforced:
•	Limit how often a single token can trigger:
o	opens
o	clicks
o	submissions
•	Limit how often a single IP can submit forms
Example policy (reasonable for demos):
•	/track/open/:token → max 20 events/hour
•	/track/click/:token → max 20 events/hour
•	/track/submit/:token → max 3 submissions/hour
•	/api/demo/token → max 5 tokens/hour
Important:
We log but do not block by default — after limit is hit:
Domain allowlisting (already partially present)
We already have:
ALLOWED_EMAIL_DOMAINS=example.com, internal.test
We will strictly enforce:
•	Demo emails can only be sent to allowed domains
•	Attempts outside allowlist:
o	rejected with a clear error message
o	logged as blocked_domain_attempt
Explicit “Demo Mode” flags
We’ll introduce:
DEMO_MODE=true
When DEMO_MODE=true:
•	Plaintext may be shown in UI (already implemented)
•	No exports
•	No bulk target upload
•	Hard caps on campaign size (e.g. max 20 targets)
•	Clear banners in admin UI:
“Demo Mode — Educational Use Only”
This also future-proofs you if you later add more features.
Content & UI safety markers
We will ensure:
•	Every phishing form page shows (subtly):
o	“This is part of an educational simulation”
•	Education page explicitly explains:
o	what was captured
o	what was NOT stored
o	how to recognize phishing in the future
This keeps the project aligned with ethical teaching.
Logging & audit transparency
For demos, visibility matters more than secrecy.
We’ll:
•	Log:
o	token generation
o	rate-limit triggers
o	blocked actions
•	Never log:
o	plaintext to files
o	sensitive fields beyond demo console output

