async function api(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: body ? {'Content-Type': 'application/json'} : {},
    body: body ? JSON.stringify(body) : undefined
  });
  if (res.status === 401) { location.href = '/admin/login.html'; throw new Error('auth'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Ошибка');
  return data;
}

// Проверка авторизации
api('/api/me').then(d => { if (!d.admin) location.href = '/admin/login.html'; });

// Переключение вкладок
document.querySelectorAll('.tab').forEach(tab => {
  tab.onclick = () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
  };
});

function logout() {
  api('/api/logout', 'POST').then(() => location.href = '/admin/login.html');
}

// ---------- Работники ----------
async function loadStaff() {
  const rows = await api('/api/staff');
  const el = document.getElementById('staffList');
  if (!rows.length) { el.innerHTML = '<p style="color:var(--muted)">Нет работников</p>'; return; }
  el.innerHTML = rows.map(s => `
    <div class="row">
      <div class="info"><b>${s.full_name}</b> — ${s.phone} ${s.position ? '· ' + s.position : ''}</div>
      <button class="btn-edit" onclick="editStaff(${s.id}, '${esc(s.full_name)}', '${esc(s.phone)}', '${esc(s.position)}')">✎</button>
      <button class="btn-del" onclick="delStaff(${s.id})">✕</button>
    </div>`).join('');
}
function esc(s) { return (s || '').replace(/'/g, "\\'"); }

document.getElementById('staffForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = Object.fromEntries(new FormData(e.target));
  try { await api('/api/staff', 'POST', fd); e.target.reset(); loadStaff(); showToast('Добавлено'); }
  catch (err) { showToast(err.message, true); }
});

async function delStaff(id) {
  if (!confirm('Удалить работника?')) return;
  await api('/api/staff/' + id, 'DELETE');
  loadStaff();
}
async function editStaff(id, name, phone, pos) {
  const n = prompt('ФИО:', name); if (n === null) return;
  const p = prompt('Телефон:', phone); if (p === null) return;
  const po = prompt('Должность:', pos) || '';
  await api('/api/staff/' + id, 'PUT', { full_name: n, phone: p, position: po });
  loadStaff();
}

// ---------- Заявки ----------
async function loadApps() {
  const rows = await api('/api/applications');
  const el = document.getElementById('appsList');
  if (!rows.length) { el.innerHTML = '<p style="color:var(--muted)">Заявок пока нет</p>'; return; }
  el.innerHTML = rows.map(a => `
    <div class="row">
      <div class="info"><b>${a.name}</b> — ${a.phone} ${a.message ? '<br><small>' + a.message + '</small>' : ''}</div>
      <button class="btn-del" onclick="delApp(${a.id})">✕</button>
    </div>`).join('');
}

async function delApp(id) {
  if (!confirm('Удалить заявку?')) return;
  await api('/api/applications/' + id, 'DELETE');
  loadApps();
}

// Запуск
loadStaff();
loadApps();