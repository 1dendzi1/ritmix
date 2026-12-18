const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/admin', express.static(path.join(__dirname, 'admin')));

app.use(session({
  secret: 'ritmix-secret-key-change-me',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 }
}));

const ADMIN_HASH = bcrypt.hashSync('ritmix123', 10);

function requireAuth(req, res, next) {
  if (req.session && req.session.admin) return next();
  return res.status(401).json({ error: 'Неавторизован' });
}

app.get('/api/staff', (req, res) => {
  const rows = db.prepare('SELECT id, full_name, phone, position FROM staff ORDER BY id').all();
  res.json(rows);
});

app.get('/api/schedule', (req, res) => {
  const rows = db.prepare('SELECT id, day, time, dance, teacher FROM schedule ORDER BY id').all();
  res.json(rows);
});

app.post('/api/applications', (req, res) => {
  const { name, phone, message } = req.body;
  if (!name || !phone) return res.status(400).json({ error: 'Заполните имя и телефон' });
  db.prepare('INSERT INTO applications (name, phone, message) VALUES (?, ?, ?)')
    .run(name, phone, message || '');
  res.json({ ok: true });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && bcrypt.compareSync(password || '', ADMIN_HASH)) {
    req.session.admin = true;
    return res.json({ ok: true });
  }
  res.status(401).json({ error: 'Неверный логин или пароль' });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', (req, res) => {
  res.json({ admin: !!(req.session && req.session.admin) });
});

app.post('/api/staff', requireAuth, (req, res) => {
  const { full_name, phone, position } = req.body;
  if (!full_name || !phone) return res.status(400).json({ error: 'ФИО и телефон обязательны' });
  const info = db.prepare('INSERT INTO staff (full_name, phone, position) VALUES (?, ?, ?)')
    .run(full_name, phone, position || '');
  res.json({ id: info.lastInsertRowid });
});

app.put('/api/staff/:id', requireAuth, (req, res) => {
  const { full_name, phone, position } = req.body;
  db.prepare('UPDATE staff SET full_name=?, phone=?, position=? WHERE id=?')
    .run(full_name, phone, position || '', req.params.id);
  res.json({ ok: true });
});

app.delete('/api/staff/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM staff WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

app.post('/api/schedule', requireAuth, (req, res) => {
  const { day, time, dance, teacher } = req.body;
  if (!day || !time || !dance) return res.status(400).json({ error: 'Заполните день, время, танец' });
  const info = db.prepare('INSERT INTO schedule (day, time, dance, teacher) VALUES (?, ?, ?, ?)')
    .run(day, time, dance, teacher || '');
  res.json({ id: info.lastInsertRowid });
});

app.put('/api/schedule/:id', requireAuth, (req, res) => {
  const { day, time, dance, teacher } = req.body;
  db.prepare('UPDATE schedule SET day=?, time=?, dance=?, teacher=? WHERE id=?')
    .run(day, time, dance, teacher || '', req.params.id);
  res.json({ ok: true });
});

app.delete('/api/schedule/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM schedule WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/applications', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM applications ORDER BY id DESC').all();
  res.json(rows);
});

app.delete('/api/applications/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM applications WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`🚀 Ритмикс запущен: http://localhost:${PORT}`);
  console.log(`🔐 Админка: http://localhost:${PORT}/admin/login.html`);
console.log(`   Логин: admin / Пароль: 28251722nd?!`);
});
