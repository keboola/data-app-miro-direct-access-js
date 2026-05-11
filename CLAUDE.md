# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm install` — install deps
- `npm run dev` — Node `--watch` reload, serves on `127.0.0.1:3000`
- `npm start` — production-style run (used by Docker / supervisord in the deployed app)

There is no lint, formatter, or test setup in this repo.

Local dev requires a `.env` and `workspace.json` (both gitignored) — see `README.md` for the exact variables. The app will crash on startup without `BRANCH_ID`, `QUERY_SERVICE_URL`, `KBC_TOKEN`, and a `KBC_WORKSPACE_MANIFEST_PATH` pointing at a JSON file containing `{"workspaceId":"..."}`.

## Architecture

This is a Keboola Data App demonstrating the JS counterpart of the "direct-grant" output-mapping pattern. It reads from and writes to `in.c-dbt-beers.beers` **directly** through Keboola's Query Service, not via the Storage API's table import/export endpoints.

Layered roughly as:

- `server.js` — Express 5 app, ESM. Two endpoints: `GET /api/beers` (capped at `READ_LIMIT = 5000`, returns `{rows, truncated, limit}`) and `POST /api/beers` (inserts one row, returns the generated `id`/`row_id`). Static files served from `public/`.
- `storage.js` — thin wrapper around `@keboola/query-service`'s `Client.executeQuery`. Exports `select(sql)` (zips columns→values into objects) and `execute(sql)`. Reads `workspaceId` once from the manifest path at import time.
- `validation.js` — `escapeSqlText` (length-checks and doubles single quotes for SQL string literals) and `parseNumberOrNull`. `server.js` builds SQL by string interpolation and relies on these to keep it safe — text values are quoted, numbers are coerced and emitted as quoted-string literals (the warehouse parses them via `TRY_CAST`).
- `public/` — vanilla HTML/CSS/JS frontend; no build step.
- `keboola-config/` — required for Docker deployment to Keboola Data Apps. Nginx fronts the Node app: external listener on `:8888` proxies to `127.0.0.1:3000`. Supervisord launches `node /app/server.js`. `setup.sh` runs `npm install` at container start.

### Non-obvious behaviours

- **Root accepts both GET and POST.** Keboola POSTs `/` on app startup as a readiness probe — `app.all('/')` in `server.js` returns `index.html` for either method. Don't switch this to `app.get` only.
- **Workspace ID lives in a JSON manifest, not an env var.** Keboola injects it as a file at the path set by `KBC_WORKSPACE_MANIFEST_PATH`. `storage.js` reads it synchronously at module load — there's no retry/reload.
- **Identifiers are hardcoded, not user input.** The table name and column list in `server.js` are written as double-quoted literals (`"in.c-dbt-beers"."beers"`). Don't introduce dynamic identifier interpolation — `escapeSqlText` only handles string *literals*, not identifiers.
- **Read cap.** `GET /api/beers` selects `LIMIT READ_LIMIT + 1` so it can detect truncation; bump both consistently if changing.

## Keboola conventions

The user follows standard Keboola git conventions: Conventional Commits with `()` scopes (not `[]`), branches named `{name}-{TICKET-NUMBER}`, PR bodies include the Release Notes template from the global CLAUDE.md. See `~/.claude/CLAUDE.md` and the `ajda-ai-knowledge/` references it pulls in.
