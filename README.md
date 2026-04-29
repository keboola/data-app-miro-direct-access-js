# Beers Data App (Node.js, Direct Storage Access)

Keboola Data App that browses and writes to `in.c-dbt-beers.beers` via the Query Service. Demonstrates the JS counterpart of the Python "direct-grant" pattern documented in the `dataapp-deployment` skill.

## Local development

1. Create a workspace in your Keboola project (Storage → Workspaces) and copy its workspace ID.
2. Create a Storage API token with read+write on `in.c-dbt-beers` and workspace access.
3. Find `BRANCH_ID` (Branches → Default branch).
4. Create `.env` (gitignored):
   ```
   BRANCH_ID=<id>
   QUERY_SERVICE_URL=https://query-service.<region>.keboola.com
   KBC_TOKEN=<token>
   KBC_WORKSPACE_MANIFEST_PATH=./workspace.json
   ```
5. Create `workspace.json` (gitignored): `{"workspaceId":"<id>"}`
6. Install + run:
   ```
   npm install
   npm run dev
   ```
7. Open http://127.0.0.1:3000

## Deploy

Push to GitHub. In Keboola, create a Data App component config pointing at this repo + branch, enable Storage Access, and add the output mapping:

```json
{
  "storage": {
    "output": {
      "tables": [
        { "destination": "in.c-dbt-beers.beers", "unload_strategy": "direct-grant" }
      ]
    }
  }
}
```
