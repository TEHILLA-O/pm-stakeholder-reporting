# ProjectHub

Automated stakeholder reporting for Harbour and Pine, a fictional London product studio. It reads a project record, judges the status from the numbers, and writes three different briefs: one for executives, one for the client, and one for the team. A person reviews and edits each brief. Only then can the app create an email draft. Nothing is sent automatically.

The demo opens with eight live engagements and a short report history, so every screen works before you add a key.

## Workflow

```mermaid
flowchart LR
  data[Project data] --> analysis[Analysis]
  analysis --> briefs[Audience briefs]
  briefs --> review[Human review]
  review --> draft[Email draft]
```

1. Project data comes from the demo set, a CSV upload, or a Google Sheet.
2. Analysis computes progress, the red amber green status, blockers, decisions, and the figures. A model may rewrite the sentences. It cannot change the status or the lists.
3. Three briefs are saved: executive, client, and team.
4. A person edits the brief and saves the review.
5. An explicit approve action creates a Gmail draft, or an in app draft when Gmail is not connected. There is no send step.

The same generate step is available as REST, as a small MCP endpoint, and from the n8n workflow in `n8n/workflow.json`. The workflow is inactive until you import it, and it does not create or send mail.

## Screenshots

![Portfolio dashboard](docs/screenshots/dashboard.png)

![Stakeholder reporting](docs/screenshots/reporting.png)

![Review and draft](docs/screenshots/review.png)

![Report history](docs/screenshots/history.png)

On a phone the same portfolio sits in one column, and the navigation opens as a drawer.

![Phone dashboard](docs/screenshots/dashboard-mobile.png)

Phone width before the read only banner, then after.

![Phone dashboard before](docs/screenshots/before-390-home.png)

![Phone dashboard after](docs/screenshots/after-390-home.png)

![Phone reporting after](docs/screenshots/after-390-reporting.png)

![Phone sign in after](docs/screenshots/after-390-login.png)

The write button stays off until an admin signs in.

![Phone write control](docs/screenshots/after-390-reporting-action.png)

## How to run

```bash
npm ci
npm run dev
```

Open http://localhost:3000. With no environment variables the portfolio, the eight projects, reporting, history, review, print, and settings all open. The banner says the public demo is read only. Set `ADMIN_PASSWORD` when you want to write briefs, import a CSV, or create a draft.

Other commands:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

A sample CSV is at `public/sample-projects.csv`. Sign in, then paste it on the Integrations page.

## Production deploy checklist

Use free tiers only. Nothing here needs a card.

1. Create a free Postgres database on [Neon](https://neon.tech) or [Supabase](https://supabase.com). Copy the connection string into `DATABASE_URL`. Hosted databases need SSL. A URL that points at `localhost` does not.
2. Apply the schema and load the demo portfolio:

```bash
npm run migrate
npm run seed
```

The app also migrates and seeds an empty database the first time it starts, so a cold start does not come up blank. `npm run seed` does not replace a database that already has projects.
3. Set `ADMIN_PASSWORD` to a long password. Set `AUTH_SECRET` to a random string of at least 16 characters so rotating the password does not have to rotate the cookie key.
4. Set `API_KEY` for n8n, curl, and `/api/mcp`. Put the same value in `PROJECTHUB_API_KEY` on the n8n host. The workflow sends it as `x-api-key`.
5. Set `NEXT_PUBLIC_SITE_URL` to the public `https` origin. That value is public. It is used for the sitemap, robots, and social cards.
6. Leave `CORS_ORIGINS` unset unless a browser on another site must call the API. If you set it, list full origins separated by commas. There is no wildcard.
7. Optional, still free: a Gemini, Groq, or OpenAI key for wording, a Google Sheets API key, a Gmail refresh token with the `gmail.compose` scope, and a Sentry DSN.
8. Deploy on the Vercel hobby plan. Open `/api/health`. You want `persistence` `postgres`, `database` `up`, and `auth` `on`.
9. Sign in, write one brief, then redeploy or restart. The brief should still be there.
10. Do not put a live Gmail refresh token on a public host unless `ADMIN_PASSWORD` and `API_KEY` are both set.

Reads stay open so visitors can look at the portfolio. Writes and the Integrations and Settings screens need a signed in admin, or the API key for a machine. `/api/mcp` requires the API key whenever `API_KEY` is set.

## Environment variables

None are required. Copy `.env.example` when you want a live connection.

| Variable | Used for |
| --- | --- |
| `GEMINI_API_KEY` | Gemini wording. Default model `gemini-2.5-flash`. |
| `GROQ_API_KEY` | Groq wording. Default model `llama-3.3-70b-versatile`. |
| `OPENAI_API_KEY` | OpenAI wording. Default model `gpt-4o-mini`. |
| `AI_PROVIDER` | `rules`, `gemini`, `groq`, or `openai`. Optional. |
| `GOOGLE_SHEETS_SPREADSHEET_ID` | Sheet to read. |
| `GOOGLE_SHEETS_API_KEY` | Key that can read that sheet. |
| `GOOGLE_SHEETS_RANGE` | Defaults to `Sheet1!A1:Z1000`. |
| `GMAIL_CLIENT_ID` | OAuth client for drafts. |
| `GMAIL_CLIENT_SECRET` | OAuth secret. |
| `GMAIL_REFRESH_TOKEN` | Refresh token with the `gmail.compose` scope. |
| `DATABASE_URL` | Postgres connection string. Neon or Supabase free tier. |
| `ADMIN_PASSWORD` | Turns on admin sign in. Writes stay off until someone signs in. |
| `AUTH_SECRET` | Cookie signing secret, 16 characters or more. Optional. |
| `API_KEY` | Key for write routes, n8n, and `/api/mcp`. |
| `CORS_ORIGINS` | Comma separated allow list. Unset means same origin only. |
| `NEXT_PUBLIC_SITE_URL` | Public origin for SEO. Not a secret. |
| `SENTRY_DSN` | Optional Sentry free tier. |
| `COOKIE_SECURE` | Force the session cookie `Secure` flag on or off. |

The first model key that is set is used. If that call fails, or the reply is not valid, the rules engine keeps the brief. Status is never taken from the model.

Gmail is used only for `drafts.create`. The code has no send method.

## Case study

Monday morning at Harbour and Pine. Nora Blake, the delivery lead, opens ProjectHub before the studio standup.

Civic Ledger is off track. The finance connection missed its date, a critical task is blocked, and the budget is past the plan. Nora opens Stakeholder reporting, checks the calculated status, and writes the three briefs. The executive brief is one paragraph, a red status, and the decision still waiting on the director of finance. The client brief tells the Borough of Rowan what moved, what is next, and that the team needs a test login. The team brief lists the blocked connection first.

Nora shortens one sentence, saves the review, and approves the client draft. It lands in the app as a draft, addressed to the client, with the line that it was not sent automatically. She prints the executive brief for the afternoon steering meeting.

The same morning the n8n schedule could call `/api/pipeline` and leave fresh briefs in the history. It would still wait for Nora before any draft exists.

## API

`GET /api` lists the routes. Useful ones:

- `GET /api/projects` and `GET /api/projects/:id`
- `POST /api/projects/import` with `{ "csv": "..." }`
- `POST /api/integrations/sheets`
- `POST /api/analyze` with `{ "projectId": "civic" }`
- `POST /api/reports/generate` with a project id or `"all"`
- `PATCH /api/reports/:id` to save an edit
- `POST /api/reports/:id/draft` with `{ "approved": true }`
- `GET /api/reports/:id/pdf`
- `POST /api/pipeline` for the scheduled run
- `POST /api/mcp` for JSON-RPC tools: `list_projects`, `get_project`, `analyze_project`, `generate_reports`, `list_reports`, `create_draft`

`create_draft` refuses the call unless `approved` is true.
