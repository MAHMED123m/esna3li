/* client dashboard */
let TOKEN = null, STATE = null, SERVICES = [], FILTER = 'all';

const REQ_STATUS = {
  new: { t: 'تم الاستلام', c: 'pending' },
  working: { t: 'جاري التنفيذ', c: 'pending' },
  delivered: { t: 'تم التسليم', c: 'done' },
  canceled: { t: 'ملغي', c: 'off' }
};
const SUB_STATUS = {
  pending: { t: 'بانتظار تأكيد الدفع', c: 'pending' },
  active: { t: 'نشط', c: 'active' },
  expired: { t: 'منتهي', c: 'off' },
  rejected: { t: 'مرفوض', c: 'fail' }
};

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const serviceName = id => (SERVICES.find(x => x.id === id) || {}).name || id || 'طلب';

function showLogin(isLogin) {
  document.getElementById('login').style.display = isLogin ? 'block' : 'none';
  document.getElementById('dash').style.display = isLogin ? 'none' : 'block';
  document.getElementById('logoutBtn').style.display = isLogin ? 'none' : 'inline-flex';
}
function currentSub() {
  if (!STATE || !STATE.subs || !STATE.subs.length) return null;
  return STATE.subs.find(s => s.status === 'active') || STATE.subs[0];
}

function renderSub() {
  const sub = currentSub();
  const st = sub ? (SUB_STATUS[sub.status] || { t: sub.status, c: 'off' }) : { t: 'لا يوجد اشتراك', c: 'off' };
  document.getElementById('stStatus').innerHTML = '<span class="status ' + st.c + '">' + st.t + '</span>';
  const left = sub ? Math.max(0, sub.count - sub.used) : 0;
  document.getElementById('stLeft').textContent = fmtNum(left);
  document.getElementById('stTotal').textContent = sub ? 'من ' + fmtNum(sub.count) : '';
  document.getElementById('stExpiry').textContent = sub && sub.expiresAt ? fmtDate(sub.expiresAt) : '—';
  document.getElementById('subPlan').textContent = sub ? sub.planName : '—';
  document.getElementById('subAmount').textContent = sub ? fmtNum(sub.amount) + ' ج.م' : '—';
  document.getElementById('subCount').textContent = sub ? fmtNum(sub.used) + ' مستخدم من ' + fmtNum(sub.count) : '—';
  document.getElementById('subStart').textContent = sub && sub.activatedAt ? fmtDate(sub.activatedAt) : '—';
  document.getElementById('subEnd').textContent = sub && sub.expiresAt ? fmtDate(sub.expiresAt) : '—';
  const pn = document.getElementById('pendingNote');
  if (sub && sub.status === 'pending') {
    pn.style.display = 'block';
    pn.innerHTML = 'اشتراكك (' + esc(sub.planName) + ' — ' + fmtNum(sub.amount) + ' ج.م) لسه <b>بانتظار تأكيد الدفع</b>. هنراجع التحويل ونفعّله، وبيوصلك تأكيد على واتساب. لو حوّلت بالفعل، ابعت رقم العملية على واتساب 01099768451.';
  } else if (sub && sub.status === 'active' && sub.expiresAt && new Date(sub.expiresAt) < new Date()) {
    pn.style.display = 'block'; pn.textContent = 'انتهت مدة اشتراكك. تقدر تجدد من صفحة الأسعار.';
  } else if (sub && sub.status === 'rejected') {
    pn.style.display = 'block'; pn.textContent = 'طلب الاشتراك اترفض. كلّمنا على واتساب 01099768451.';
  } else pn.style.display = 'none';
}

function renderOrders() {
  const list = document.getElementById('reqList');
  const all = (STATE && STATE.orders) || [];
  const reqs = FILTER === 'all' ? all : all.filter(o => o.status === FILTER);
  if (!reqs.length) {
    list.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/></svg>' + (all.length ? 'مفيش طلبات بالحالة دي.' : 'مفيش طلبات لسه. ابدأ طلبك الأول من تبويب «طلب جديد».') + '</div>';
    return;
  }
  list.innerHTML = reqs.map(r => {
    const s = REQ_STATUS[r.status] || { t: r.status, c: 'off' };
    const dl = (r.status === 'delivered' && r.dlToken) ? '<a class="btn btn-primary btn-sm" href="/api/download?t=' + encodeURIComponent(r.dlToken) + '">تحميل الملف</a>' : '';
    return '<div class="item"><div><div class="t">' + esc(r.title) + '</div>' +
      '<div class="m">' + esc(serviceName(r.service)) + ' · ' + fmtDateTime(r.createdAt) + '</div>' +
      '<div style="margin-top:8px"><span class="status ' + s.c + '">' + s.t + '</span></div></div>' +
      '<div class="item-actions">' + dl + '</div></div>';
  }).join('');
}

function renderNotifs() {
  const list = document.getElementById('notifList');
  const ns = (STATE && STATE.notifications) || [];
  const pill = document.getElementById('unreadPill');
  if (STATE && STATE.unread) { pill.style.display = 'inline-block'; pill.textContent = STATE.unread; pill.className = 'pill'; }
  else pill.style.display = 'none';
  if (!ns.length) { list.innerHTML = '<div class="empty">مفيش إشعارات لسه.</div>'; return; }
  list.innerHTML = ns.map(n => '<div class="item" style="' + (n.read ? '' : 'border-color:var(--brand)') + '"><div><div class="t">' + esc(n.title) + '</div><div class="m">' + esc(n.body) + '</div>' +
    '<div class="m muted" style="margin-top:6px;font-size:12px">' + fmtDateTime(n.createdAt) + '</div></div>' +
    (n.read ? '' : '<span class="status active">جديد</span>') + '</div>').join('');
}

function render() {
  showLogin(false);
  const c = STATE.client || {};
  document.getElementById('hello').textContent = 'أهلاً ' + (c.name || '');
  document.getElementById('pname').value = c.name || '';
  document.getElementById('pemail').value = c.email || '';
  document.getElementById('pphone').value = c.phone || '—';
  renderSub(); renderOrders(); renderNotifs();
}

async function loadMe() { STATE = await api('/me', { token: TOKEN }); render(); }

document.addEventListener('DOMContentLoaded', function () {
  try {
    const hp = new URLSearchParams((location.hash || '').replace(/^#/, ''));
    const ht = hp.get('token');
    if (ht) { localStorage.setItem('mk_token', ht); history.replaceState(null, '', location.pathname + location.search); }
    if (location.search.indexOf('error=') > -1) setTimeout(function () { toast('تعذّر الدخول بحساب جوجل. جرّب تاني أو استخدم رقم واتساب.'); }, 400);
  } catch (e) {}

  api('/config').then(function (c) {
    if (c.googleAuth) document.getElementById('googleBtn').style.display = 'inline-flex';
    else document.getElementById('orSep').style.display = 'none';
    SERVICES = c.services || [];
    document.getElementById('service').innerHTML = SERVICES.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>'; }).join('');
  }).catch(function () {});

  TOKEN = localStorage.getItem('mk_token') || null;
  if (TOKEN) loadMe().catch(function () { TOKEN = null; localStorage.removeItem('mk_token'); showLogin(true); });
  else {
    const ph = localStorage.getItem('mk_pending_phone');
    if (ph) document.getElementById('lphone').value = ph;
    showLogin(true);
  }

  document.getElementById('loginForm').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    const err = document.getElementById('lerr'); err.classList.remove('show');
    const phone = document.getElementById('lphone').value.replace(/[^\d+]/g, '');
    const code = document.getElementById('lcode').value.replace(/\D/g, '');
    const btn = document.getElementById('loginBtn'); btn.disabled = true; btn.textContent = 'جاري الدخول…';
    try {
      const res = await api('/login', { method: 'POST', body: { phone: phone, code: code } });
      TOKEN = res.token; localStorage.setItem('mk_token', TOKEN);
      await loadMe();
    } catch (e) { err.textContent = e.message; err.classList.add('show'); }
    finally { btn.disabled = false; btn.textContent = 'دخول'; }
  });

  document.getElementById('logoutBtn').addEventListener('click', function () {
    TOKEN = null; localStorage.removeItem('mk_token'); showLogin(true);
  });

  document.getElementById('dtabs').addEventListener('click', function (ev) {
    const b = ev.target.closest('.dtab'); if (!b) return;
    document.querySelectorAll('.dtab').forEach(function (t) { t.classList.toggle('active', t === b); });
    ['sub', 'orders', 'new', 'notifs', 'profile'].forEach(function (t) {
      document.getElementById('tab-' + t).style.display = t === b.dataset.tab ? 'block' : 'none';
    });
  });

  document.getElementById('orderFilters').addEventListener('click', function (ev) {
    const b = ev.target.closest('[data-f]'); if (!b) return;
    FILTER = b.dataset.f;
    document.querySelectorAll('#orderFilters .btn').forEach(function (x) { x.classList.toggle('btn-primary', x === b); x.classList.toggle('btn-ghost', x !== b); });
    renderOrders();
  });

  document.getElementById('readAll').addEventListener('click', async function () {
    try { await api('/notif-read', { method: 'POST', token: TOKEN, body: {} }); await loadMe(); toast('تم تحديد الكل كمقروء'); }
    catch (e) { toast(e.message); }
  });

  document.getElementById('saveProfile').addEventListener('click', async function () {
    const err = document.getElementById('perr'); err.classList.remove('show');
    try {
      await api('/profile', { method: 'POST', token: TOKEN, body: { name: document.getElementById('pname').value.trim(), email: document.getElementById('pemail').value.trim() } });
      toast('تم حفظ البيانات.'); await loadMe();
    } catch (e) { err.textContent = e.message; err.classList.add('show'); }
  });

  const fi = document.getElementById('files');
  fi.addEventListener('change', function () {
    const fs = Array.prototype.slice.call(fi.files || []);
    const chip = document.getElementById('fileName');
    if (!fs.length) { chip.style.display = 'none'; return; }
    if (fs.some(function (f) { return f.size > 4 * 1024 * 1024; })) { toast('كل ملف لازم يكون أقل من 4 ميجا.'); fi.value = ''; chip.style.display = 'none'; return; }
    chip.textContent = fs.map(function (f) { return f.name; }).join(' · ');
    chip.style.display = 'inline-flex';
  });

  document.getElementById('reqForm').addEventListener('submit', async function (ev) {
    ev.preventDefault();
    const err = document.getElementById('rerr'); err.classList.remove('show');
    const title = document.getElementById('title').value.trim();
    const desc = document.getElementById('desc').value.trim();
    if (title.length < 3) { err.textContent = 'اكتب عنوانًا واضحًا للطلب.'; err.classList.add('show'); return; }
    if (desc.length < 15) { err.textContent = 'اكتب تفاصيل أوضح للطلب.'; err.classList.add('show'); return; }
    const btn = document.getElementById('reqBtn'); btn.disabled = true; btn.textContent = 'جاري الإرسال…';
    try {
      const fs = Array.prototype.slice.call(fi.files || []).slice(0, 3);
      const files = [];
      for (const f of fs) files.push({ name: f.name, b64: await fileToBase64(f) });
      await api('/order', { method: 'POST', token: TOKEN, body: { service: document.getElementById('service').value, title: title, desc: desc, files: files } });
      toast('استلمنا طلبك، جاري التنفيذ، هيوصلك في أقرب وقت.');
      document.getElementById('reqForm').reset();
      document.getElementById('fileName').style.display = 'none';
      await loadMe();
      document.querySelector('.dtab[data-tab="orders"]').click();
    } catch (e) { err.textContent = e.message; err.classList.add('show'); }
    finally { btn.disabled = false; btn.textContent = 'إرسال الطلب'; }
  });
});
