import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { select, execute } from './storage.js';
import { ValidationError, escapeSqlText, parseNumberOrNull } from './validation.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);
const TABLE = '"in.c-dbt-beers"."beers"';
const READ_LIMIT = 5000;

const app = express();
app.use(express.json());

app.get('/api/beers', async (_req, res) => {
  try {
    const sql = `
      SELECT
        "row_id" AS "row_id",
        "id" AS "id",
        "name" AS "name",
        "style" AS "style",
        "brewery_id" AS "brewery_id",
        TRY_CAST("abv" AS FLOAT) AS "abv",
        TRY_CAST("ibu" AS FLOAT) AS "ibu",
        TRY_CAST("ounces" AS FLOAT) AS "ounces"
      FROM ${TABLE}
      LIMIT ${READ_LIMIT + 1}
    `;
    const rows = await select(sql);
    const truncated = rows.length > READ_LIMIT;
    res.json({
      rows: rows.slice(0, READ_LIMIT),
      truncated,
      limit: READ_LIMIT,
    });
  } catch (err) {
    console.error('GET /api/beers', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/beers', async (req, res) => {
  try {
    const b = req.body ?? {};

    const name = escapeSqlText(b.name ?? '', 'name');
    if (!name) throw new ValidationError('name is required');

    const style = escapeSqlText(b.style ?? '', 'style');
    const breweryId = escapeSqlText(b.brewery_id ?? '', 'brewery_id');
    const abv = parseNumberOrNull(b.abv, 'abv');
    const ibu = parseNumberOrNull(b.ibu, 'ibu');
    const ounces = parseNumberOrNull(b.ounces, 'ounces');

    const id = randomUUID().replace(/-/g, '');
    const rowId = randomUUID().replace(/-/g, '');

    const numericValue = (n) => (n == null ? "''" : `'${n}'`);

    const sql = `
      INSERT INTO ${TABLE}
        ("row_id","id","name","style","brewery_id","abv","ibu","ounces")
      VALUES
        ('${rowId}','${id}','${name}','${style}','${breweryId}',
         ${numericValue(abv)}, ${numericValue(ibu)}, ${numericValue(ounces)})
    `;
    await execute(sql);

    res.status(201).json({ id, row_id: rowId });
  } catch (err) {
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
    } else {
      console.error('POST /api/beers', err);
      res.status(500).json({ error: err.message });
    }
  }
});

// Static + root (Keboola POSTs to / on startup — handle GET and POST)
app.use(express.static(path.join(__dirname, 'public'), { index: false }));
app.all('/', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, '127.0.0.1', () => {
  console.log(`http://127.0.0.1:${PORT}`);
});
