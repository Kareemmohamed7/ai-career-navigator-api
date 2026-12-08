import express from 'express';
import crypto from 'crypto';
import { db } from './db.js';
import { parseCV, matchJob, buildPlan, scoreTest, readiness, SKILL_DICT } from './engine-src/engine.js';

const app = express();
app.use(express.json({ limit: '1mb' }));
// CORS: the frontend is served from a different origin (Surge), so the API must allow it.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
const SECRET = process.env.AICN_SECRET || 'dev-secret-change-me';
const PORT = process.env.PORT || 4000;

const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const tokenFor = (id) => `${id}.${crypto.createHmac('sha256', SECRET).update(String(id)).digest('hex').slice(0, 32)}`;
const userFrom = (req) => {
  const h = req.headers.authorization || '';
  const [id, sig] = h.replace('Bearer ', '').split('.');
  if (!id || !sig) return null;
  if (tokenFor(id).split('.')[1] !== sig) return null;
  return db.prepare('SELECT * FROM users WHERE id = ?').get(+id) || null;
};
const auth = (req, res, next) => { const u = userFrom(req); if (!u) return res.status(401).json({ error: 'unauthorized' }); req.user = u; next(); };

const userSkills = (id) => db.prepare('SELECT skill_id AS id, level FROM skills WHERE user_id = ?').all(id)
  .map((s) => ({ ...s, name: (SKILL_DICT.find((d) => d.id === s.id) || {}).name || s.id }));

const profileOf = (u) => ({
  id: u.id, name: u.name, email: u.email, headline: u.headline, city: u.city, years: u.years,
  links: JSON.parse(u.links || '{}'), goal: u.goal, skills: userSkills(u.id),
  cv: u.cv_text ? { score: u.cv_score, quality: JSON.parse(u.cv_quality || '{}'), parsed: JSON.parse(u.cv_parsed || '{}') } : null,
  readiness: readiness(userSkills(u.id)),
});

const upsertSkill = db.prepare(`INSERT INTO skills (user_id, skill_id, level, source, updated_at)
  VALUES (?,?,?,?,CURRENT_TIMESTAMP)
  ON CONFLICT(user_id, skill_id) DO UPDATE SET level = MAX(level, excluded.level), source = excluded.source, updated_at = CURRENT_TIMESTAMP`);

app.get('/api/health', (_q, r) => r.json({ ok: true, jobs: db.prepare('SELECT COUNT(*) c FROM jobs').get().c }));

app.post('/api/auth/signup', (req, res) => {
  const { name, email, password, headline = '', city = '', goal = '' } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'name, email and password are required' });
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email.toLowerCase())) return res.status(409).json({ error: 'email_exists' });
  const salt = crypto.randomBytes(16).toString('hex');
  const info = db.prepare('INSERT INTO users (name,email,pass_hash,salt,headline,city,goal) VALUES (?,?,?,?,?,?,?)')
    .run(name, email.toLowerCase(), hash(password, salt), salt, headline, city, goal);
  const id = info.lastInsertRowid;
  const skills = Array.isArray(req.body.skills) ? req.body.skills : [];
  for (const s of skills) upsertSkill.run(id, s.id || s, s.level || 55, 'signup');
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  res.json({ token: tokenFor(id), profile: profileOf(u) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get((email || '').toLowerCase());
  if (!u || hash(password || '', u.salt) !== u.pass_hash) return res.status(401).json({ error: 'wrong_credentials' });
  res.json({ token: tokenFor(u.id), profile: profileOf(u) });
});

app.get('/api/me', auth, (req, res) => res.json({ profile: profileOf(req.user) }));

app.put('/api/profile', auth, (req, res) => {
  const b = req.body || {};
  db.prepare('UPDATE users SET name=COALESCE(?,name), headline=COALESCE(?,headline), city=COALESCE(?,city), years=COALESCE(?,years), links=COALESCE(?,links), goal=COALESCE(?,goal) WHERE id=?')
    .run(b.name ?? null, b.headline ?? null, b.city ?? null, b.years ?? null, b.links ? JSON.stringify(b.links) : null, b.goal ?? null, req.user.id);
  if (Array.isArray(b.skills)) for (const s of b.skills) upsertSkill.run(req.user.id, s.id, s.level, 'manual');
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ profile: profileOf(u) });
});

app.post('/api/cv', auth, (req, res) => {
  const text = (req.body && req.body.text) || '';
  if (text.trim().length < 40) return res.status(400).json({ error: 'cv_text_too_short' });
  const p = parseCV(text);
  const tx = db.transaction(() => {
    db.prepare('UPDATE users SET cv_text=?, cv_score=?, cv_quality=?, cv_parsed=? WHERE id=?')
      .run(text, p.score, JSON.stringify(p.quality), JSON.stringify({ name: p.name, email: p.email, phone: p.phone, city: p.city, links: p.links, experience: p.experience, education: p.education, years: p.years, suggestions: p.suggestions, skills: p.skills }), req.user.id);
    for (const s of p.skills) upsertSkill.run(req.user.id, s.id, s.level, 'cv');
    if (p.city) db.prepare('UPDATE users SET city = ? WHERE id = ? AND (city IS NULL OR city = "")').run(p.city, req.user.id);
    if (p.years) db.prepare('UPDATE users SET years = MAX(years, ?) WHERE id = ?').run(p.years, req.user.id);
  });
  tx();
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ profile: profileOf(u), parsed: p });
});

const jobs = () => db.prepare('SELECT * FROM jobs').all().map((j) => ({ ...j, requirements: JSON.parse(j.requirements), tags: JSON.parse(j.tags) }));

app.get('/api/jobs', (req, res) => {
  const u = userFrom(req);
  const list = jobs().map((j) => {
    const base = { ...j };
    if (!u) return { ...base, match: null };
    const m = matchJob({ skills: userSkills(u.id), years: u.years, city: u.city }, j);
    return { ...base, match: m.total, breakdown: { skills: m.skills, experience: m.experience, location: m.location }, matched: m.matched.map((x) => x.name), missing: m.missing.map((x) => x.name) };
  }).sort((a, b) => (b.match ?? 0) - (a.match ?? 0));
  res.json({ jobs: list, count: list.length });
});

app.get('/api/jobs/:id', (req, res) => {
  const u = userFrom(req);
  const j = jobs().find((x) => x.id === req.params.id);
  if (!j) return res.status(404).json({ error: 'not_found' });
  if (!u) return res.json({ job: j, match: null });
  const prof = { skills: userSkills(u.id), years: u.years, city: u.city };
  const m = matchJob(prof, j);
  const plan = buildPlan(prof, j);
  db.prepare(`INSERT INTO plans (user_id, job_id, plan, updated_at) VALUES (?,?,?,CURRENT_TIMESTAMP)
    ON CONFLICT(user_id) DO UPDATE SET job_id=excluded.job_id, plan=excluded.plan, updated_at=CURRENT_TIMESTAMP`).run(u.id, j.id, JSON.stringify(plan));
  res.json({ job: j, match: m, plan });
});

app.get('/api/plan', auth, (req, res) => {
  const jobId = req.query.jobId;
  const j = jobId ? jobs().find((x) => x.id === jobId) : jobs()[0];
  res.json({ plan: buildPlan({ skills: userSkills(req.user.id), years: req.user.years, city: req.user.city }, j) });
});

app.post('/api/applications', auth, (req, res) => {
  const jobId = req.body && req.body.jobId;
  if (!jobs().some((j) => j.id === jobId)) return res.status(404).json({ error: 'job_not_found' });
  if (db.prepare('SELECT 1 FROM applications WHERE user_id=? AND job_id=?').get(req.user.id, jobId)) return res.status(409).json({ error: 'already_applied' });
  db.prepare('INSERT INTO applications (user_id, job_id, status) VALUES (?,?,?)').run(req.user.id, jobId, 'review');
  res.json({ ok: true });
});

app.get('/api/applications', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM applications WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  const all = jobs();
  res.json({ applications: rows.map((r) => ({ ...r, job: all.find((j) => j.id === r.job_id) })) });
});

app.get('/api/tests', auth, (req, res) => {
  const rows = db.prepare('SELECT skill_id, MAX(score) score, MAX(taken_at) taken_at FROM tests WHERE user_id=? GROUP BY skill_id').all(req.user.id);
  res.json({ tests: SKILL_DICT.map((s) => ({ id: s.id, name: s.name, ...(rows.find((r) => r.skill_id === s.id) || {}) })) });
});

app.post('/api/tests/:skill/submit', auth, (req, res) => {
  const { questions, answers } = req.body || {};
  const score = scoreTest(questions || [], answers || []);
  db.prepare('INSERT INTO tests (user_id, skill_id, score) VALUES (?,?,?)').run(req.user.id, req.params.skill, score);
  db.prepare('UPDATE skills SET level = ?, source = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id=? AND skill_id=?').run(score, 'test', req.user.id, req.params.skill);
  res.json({ score });
});

app.get('/api/company/applicants', (req, res) => {
  const rows = db.prepare(`SELECT u.id, u.name, u.headline, u.city, u.years, a.job_id, a.status, a.created_at FROM applications a JOIN users u ON u.id = a.user_id ORDER BY a.created_at DESC`).all();
  const all = jobs();
  res.json({ applicants: rows.map((r) => ({ ...r, job: all.find((j) => j.id === r.job_id) })) });
});

app.use((_q, r) => r.status(404).json({ error: 'not_found' }));
app.listen(PORT, async () => {
  console.log('AI Career Navigator API on :' + PORT);
  // On hosts with an ephemeral disk (e.g. free tiers) the database starts empty,
  // so seed the sample jobs whenever the table is empty. Idempotent.
  try {
    const n = db.prepare('SELECT COUNT(*) AS c FROM jobs').get().c;
    if (!n) { await import('./seed.js'); console.log('seeded jobs on boot'); }
  } catch (e) { console.error('seed skipped:', e.message); }
});
