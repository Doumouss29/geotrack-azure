import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = Number(process.env.PORT || 3001);
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/accurate_geo_track';
const shouldUseSsl =
  process.env.DATABASE_SSL === 'true' ||
  connectionString.includes('sslmode=require') ||
  process.env.NODE_ENV === 'production';

const pool = new pg.Pool({
  connectionString,
  ssl: shouldUseSsl ? { rejectUnauthorized: false } : false,
});

app.use(cors({ origin: process.env.CORS_ORIGIN || true, credentials: true }));
app.use(express.json({ limit: '25mb' }));
app.use('/uploads', express.static(uploadDir));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});
const upload = multer({ storage });

function normalize(row) {
  return {
    id: row.id,
    ...row.data,
    created_date: row.created_date,
    updated_date: row.updated_date,
  };
}

function getValue(record, field) {
  return record[field] ?? record.data?.[field] ?? null;
}

function applyFilter(records, filter = {}) {
  if (!filter || Object.keys(filter).length === 0) return records;
  return records.filter((r) => Object.entries(filter).every(([key, value]) => {
    const current = r[key];
    if (Array.isArray(value)) return value.includes(current);
    return current === value;
  }));
}

function applySort(records, sort) {
  if (!sort) return records;
  const desc = sort.startsWith('-');
  const field = desc ? sort.slice(1) : sort;
  return [...records].sort((a, b) => {
    const av = getValue(a, field);
    const bv = getValue(b, field);
    if (av == null && bv == null) return 0;
    if (av == null) return desc ? 1 : -1;
    if (bv == null) return desc ? -1 : 1;
    if (av < bv) return desc ? 1 : -1;
    if (av > bv) return desc ? -1 : 1;
    return 0;
  });
}

async function ensureDevUser() {
  const email = process.env.DEV_USER_EMAIL || 'admin@local.test';
  const user = {
    email,
    full_name: process.env.DEV_USER_NAME || 'Admin Local',
    first_name: process.env.DEV_USER_FIRST_NAME || 'Admin',
    last_name: process.env.DEV_USER_LAST_NAME || 'Local',
    role: process.env.DEV_USER_ROLE || 'super_admin',
    status: 'actif',
  };
  const existing = await pool.query(
    "SELECT * FROM base44_records WHERE entity='User' AND data->>'email'=$1 LIMIT 1",
    [email]
  );
  if (existing.rows.length) {
    const row = existing.rows[0];
    await pool.query('UPDATE base44_records SET data = data || $1::jsonb, updated_date = now() WHERE id=$2', [JSON.stringify(user), row.id]);
    return { id: row.id, ...row.data, ...user, created_date: row.created_date, updated_date: new Date().toISOString() };
  }
  const created = await pool.query(
    "INSERT INTO base44_records(entity, data) VALUES('User', $1::jsonb) RETURNING *",
    [JSON.stringify(user)]
  );
  return normalize(created.rows[0]);
}

app.get('/health', (_req, res) => res.json({ ok: true }));

app.get('/api/apps/public/prod/public-settings/by-id/:appId', (req, res) => {
  res.json({ id: req.params.appId || 'local', public_settings: { requiresAuth: false } });
});

app.get('/api/auth/me', async (_req, res, next) => {
  try { res.json(await ensureDevUser()); } catch (e) { next(e); }
});

app.post('/api/auth/logout', (_req, res) => res.json({ ok: true }));
app.post('/api/auth/login', (_req, res) => res.json({ ok: true }));

app.get('/api/entities/:entity', async (req, res, next) => {
  try {
    const { entity } = req.params;
    const filter = req.query.filter ? JSON.parse(req.query.filter) : {};
    const sort = req.query.sort || '';
    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const result = await pool.query('SELECT * FROM base44_records WHERE entity=$1', [entity]);
    let rows = result.rows.map(normalize);
    rows = applyFilter(rows, filter);
    rows = applySort(rows, sort);
    if (limit) rows = rows.slice(0, limit);
    res.json(rows);
  } catch (e) { next(e); }
});

app.post('/api/entities/:entity', async (req, res, next) => {
  try {
    const { entity } = req.params;
    const result = await pool.query(
      'INSERT INTO base44_records(entity, data) VALUES($1, $2::jsonb) RETURNING *',
      [entity, JSON.stringify(req.body || {})]
    );
    res.status(201).json(normalize(result.rows[0]));
  } catch (e) { next(e); }
});

app.patch('/api/entities/:entity/:id', async (req, res, next) => {
  try {
    const { entity, id } = req.params;
    const result = await pool.query(
      'UPDATE base44_records SET data = data || $1::jsonb, updated_date = now() WHERE entity=$2 AND id=$3 RETURNING *',
      [JSON.stringify(req.body || {}), entity, id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(normalize(result.rows[0]));
  } catch (e) { next(e); }
});

app.delete('/api/entities/:entity/:id', async (req, res, next) => {
  try {
    const { entity, id } = req.params;
    await pool.query('DELETE FROM base44_records WHERE entity=$1 AND id=$2', [entity, id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Missing file' });
  const baseUrl = process.env.PUBLIC_BASE_URL || `http://localhost:${PORT}`;
  res.json({ file_url: `${baseUrl}/uploads/${req.file.filename}` });
});

app.post('/api/functions/:name', (_req, res) => {
  // Stub local : les emails/notifications Base44 ne sont pas exécutés en local.
  res.json({ ok: true });
});

app.post('/api/users/invite', (_req, res) => {
  // Stub local : à remplacer par ton vrai système d'invitation si nécessaire.
  res.json({ ok: true });
});

// En production, le backend Express sert aussi le frontend Vite compilé dans /dist.
// Les routes API doivent rester déclarées AVANT ce bloc.
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => console.log(`Local API listening on http://localhost:${PORT}`));
