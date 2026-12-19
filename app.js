const API = (window.ADMIN_CONFIG?.API_BASE_URL || '').trim().replace(/\/$/, '');
const $ = (id) => document.getElementById(id);

let token = sessionStorage.getItem('adminToken') || '';
let allUsers = [];

/* ===================== Theme ===================== */
function applyTheme(mode) {
  document.documentElement.setAttribute('data-theme', mode);
  $('themeToggle').textContent = mode === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('adminTheme', mode);
}
applyTheme(localStorage.getItem('adminTheme') || 'light');
$('themeToggle').onclick = () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
};

/* ===================== Toasts ===================== */
function toast(message, type = 'info') {
  const host = $('toastHost');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const icon = type === 'success' ? '✅' : type === 'error' ? '⚠️' : 'ℹ️';
  el.innerHTML = `<span>${icon}</span><span>${message}</span>`;
  host.appendChild(el);
  setTimeout(() => {
    el.classList.add('leaving');
    setTimeout(() => el.remove(), 250);
  }, 3200);
}

/* ===================== Modal helpers ===================== */
function openModal(id) { $(id).classList.remove('hidden'); }
function closeModal(id) { $(id).classList.add('hidden'); }
document.querySelectorAll('.modal-backdrop').forEach((bd) => {
  bd.addEventListener('click', (e) => { if (e.target === bd) bd.classList.add('hidden'); });
});

function confirmDialog(text) {
  return new Promise((resolve) => {
    $('confirmText').textContent = text;
    openModal('confirmBackdrop');
    const cleanup = () => {
      closeModal('confirmBackdrop');
      okBtn.onclick = null;
      cancelBtn.onclick = null;
    };
    const okBtn = $('confirmOk');
    const cancelBtn = $('confirmCancel');
    okBtn.onclick = () => { cleanup(); resolve(true); };
    cancelBtn.onclick = () => { cleanup(); resolve(false); };
  });
}

/* ===================== Session ===================== */
function ensureApiConfigured() {
  if (!API || API.includes('YOUR-BACKEND')) {
    throw new Error('Backend URL is not configured. Set API_BASE_URL in config.js.');
  }
}
function showDashboard(on) {
  $('loginScreen').classList.toggle('hidden', on);
  $('dashboard').classList.toggle('hidden', !on);
}
function clearSession() {
  token = '';
  sessionStorage.removeItem('adminToken');
  showDashboard(false);
}
async function request(path, options = {}) {
  ensureApiConfigured();
  const response = await fetch(API + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    clearSession();
    throw new Error('Admin session expired. Please sign in again.');
  }
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
}

/* ===================== Login ===================== */
$('togglePassword').onclick = () => {
  const input = $('loginPassword');
  input.type = input.type === 'password' ? 'text' : 'password';
  $('togglePassword').textContent = input.type === 'password' ? '👁️' : '🙈';
};

$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('loginError').textContent = '';
  const btn = $('loginSubmit');
  setBusy(btn, true);
  const form = new FormData(e.currentTarget);
  try {
    ensureApiConfigured();
    const response = await fetch(API + '/api/v1/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || 'Sign in failed');
    if (!data.token) throw new Error('The server did not return an admin session token.');
    token = data.token;
    sessionStorage.setItem('adminToken', token);
    showDashboard(true);
    toast('Welcome back!', 'success');
    await loadAccounts();
  } catch (err) {
    $('loginError').textContent = err.message || 'Unable to sign in.';
  } finally {
    setBusy(btn, false);
  }
});

function setBusy(btn, busy) {
  btn.disabled = busy;
  btn.querySelector('.btn-label').style.opacity = busy ? 0 : 1;
  btn.querySelector('.spinner').hidden = !busy;
}

/* ===================== Count-up animation ===================== */
function countUp(el, target) {
  const start = Number(el.textContent) || 0;
  const duration = 500;
  const t0 = performance.now();
  function tick(now) {
    const p = Math.min(1, (now - t0) / duration);
    el.textContent = Math.round(start + (target - start) * p);
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function renderStats(users) {
  const total = users.length;
  const active = users.filter((u) => u.is_active).length;
  const disabled = total - active;
  const todayStr = new Date().toISOString().slice(0, 10);
  const today = users.filter((u) => (u.created_at || '').slice(0, 10) === todayStr).length;
  countUp($('statTotal'), total);
  countUp($('statActive'), active);
  countUp($('statDisabled'), disabled);
  countUp($('statToday'), today);
}

/* ===================== Accounts list ===================== */
function initials(name, phone) {
  const source = (name || phone || '?').trim();
  return source
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function applyFilters() {
  const q = $('searchInput').value.trim().toLowerCase();
  const sort = $('sortSelect').value;

  let list = allUsers.filter((u) => {
    if (!q) return true;
    return (
      (u.phone_number || '').toLowerCase().includes(q) ||
      (u.display_name || '').toLowerCase().includes(q)
    );
  });

  list = list.slice().sort((a, b) => {
    if (sort === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
    if (sort === 'name') return (a.display_name || '').localeCompare(b.display_name || '');
    if (sort === 'active') return Number(b.is_active) - Number(a.is_active);
    return new Date(b.created_at) - new Date(a.created_at); // newest
  });

  renderList(list);
  $('resultCount').textContent = `${list.length} of ${allUsers.length}`;
}

function renderList(users) {
  const target = $('accountList');
  target.innerHTML = '';
  $('emptyState').classList.toggle('hidden', users.length > 0);

  users.forEach((user, i) => {
    const row = document.createElement('div');
    row.className = 'account-card';
    row.style.animationDelay = `${Math.min(i, 8) * 0.04}s`;

    row.innerHTML = `
      <div class="avatar">${initials(user.display_name, user.phone_number)}</div>
      <div class="account-info">
        <strong>${user.display_name || 'Sandbox account'}</strong>
        <div class="sub">
          <span>${user.phone_number}</span>
          <span class="badge ${user.is_active ? 'active' : 'disabled'}">${user.is_active ? 'Active' : 'Disabled'}</span>
        </div>
      </div>
      <div class="account-actions">
        <button class="icon-btn" data-action="copy" title="Copy phone number">📋</button>
        <button class="icon-btn" data-action="reset-pin" title="Reset PIN">🔑</button>
        <div class="switch ${user.is_active ? 'on' : ''}" data-action="toggle" title="Enable / disable"></div>
      </div>
    `;

    row.querySelector('[data-action="copy"]').onclick = () => {
      navigator.clipboard?.writeText(user.phone_number);
      toast('Phone number copied', 'info');
    };
    row.querySelector('[data-action="reset-pin"]').onclick = () => openResetPinModal(user);
    row.querySelector('[data-action="toggle"]').onclick = () => toggleActive(user);

    target.appendChild(row);
  });
}

async function loadAccounts() {
  $('skeletonList').classList.remove('hidden');
  $('accountList').innerHTML = '';
  $('emptyState').classList.add('hidden');
  try {
    const data = await request('/api/v1/admin/users');
    allUsers = Array.isArray(data.users) ? data.users : [];
    renderStats(allUsers);
    applyFilters();
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    $('skeletonList').classList.add('hidden');
  }
}

$('searchInput').addEventListener('input', applyFilters);
$('sortSelect').addEventListener('change', applyFilters);
$('refreshBtn').onclick = loadAccounts;

/* ===================== Toggle active ===================== */
async function toggleActive(user) {
  const verb = user.is_active ? 'disable' : 'enable';
  const ok = await confirmDialog(`${verb.charAt(0).toUpperCase() + verb.slice(1)} account ${user.phone_number}?`);
  if (!ok) return;
  try {
    await request(`/api/v1/admin/users/${encodeURIComponent(user.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !user.is_active }),
    });
    toast(`Account ${verb}d`, 'success');
    await loadAccounts();
  } catch (err) {
    toast(err.message, 'error');
  }
}

/* ===================== Create account modal ===================== */
function randomPin() {
  return String(Math.floor(100000 + Math.random() * 900000));
}
$('openCreateBtn').onclick = () => {
  $('createForm').reset();
  $('createError').textContent = '';
  openModal('createModalBackdrop');
};
$('closeCreateModal').onclick = () => closeModal('createModalBackdrop');
$('generatePin').onclick = () => { $('createPin').value = randomPin(); };

$('createForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('createError').textContent = '';
  const btn = $('createSubmit');
  setBusy(btn, true);
  const form = new FormData(e.currentTarget);
  try {
    await request('/api/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        phoneNumber: String(form.get('phoneNumber') || '').trim(),
        pin: String(form.get('pin') || ''),
        displayName: String(form.get('displayName') || '').trim(),
      }),
    });
    closeModal('createModalBackdrop');
    toast('Account created', 'success');
    await loadAccounts();
  } catch (err) {
    $('createError').textContent = err.message;
  } finally {
    setBusy(btn, false);
  }
});

/* ===================== Reset PIN modal ===================== */
let pinTargetUser = null;
function openResetPinModal(user) {
  pinTargetUser = user;
  $('pinForm').reset();
  $('pinError').textContent = '';
  $('pinModalTarget').textContent = `${user.display_name || 'Sandbox account'} · ${user.phone_number}`;
  openModal('pinModalBackdrop');
}
$('closePinModal').onclick = () => closeModal('pinModalBackdrop');
$('generateResetPin').onclick = () => { $('resetPinInput').value = randomPin(); };

$('pinForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('pinError').textContent = '';
  const btn = $('pinSubmit');
  setBusy(btn, true);
  const pin = new FormData(e.currentTarget).get('pin');
  if (!/^\d{6}$/.test(pin)) {
    $('pinError').textContent = 'PIN must be exactly 6 digits';
    setBusy(btn, false);
    return;
  }
  try {
    await request(`/api/v1/admin/users/${encodeURIComponent(pinTargetUser.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ pin }),
    });
    closeModal('pinModalBackdrop');
    toast('PIN updated', 'success');
    await loadAccounts();
  } catch (err) {
    $('pinError').textContent = err.message;
  } finally {
    setBusy(btn, false);
  }
});

/* ===================== Logout ===================== */
$('logoutBtn').onclick = async () => {
  const ok = await confirmDialog('Sign out of the admin console?');
  if (ok) clearSession();
};

/* ===================== Boot ===================== */
if (token) {
  showDashboard(true);
  loadAccounts();
} else {
  showDashboard(false);
}
