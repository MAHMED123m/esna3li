/* admin panel */
let AT = null, DATA = null, EMAIL = '';

const SUB_ST = { pending: { t: 'بانتظار الدفع', c: 'pending' }, active: { t: 'نشط', c: 'active' }, expired: { t: 'منتهي', c: 'off' }, rejected: { t: 'مرفوض', c: 'fail' } };
const ORD_ST = { new: { t: 'تم الاستلام', c: 'pending' }, working: { t: 'جاري التنفيذ', c: 'pending' }, delivered: { t: 'تم التسليم', c: 'done' }, canceled: { t: 'ملغي', c: 'off' } };
const SVC = { research: 'أبحاث علمية', summary: 'تلخيص كتب', book: 'كتابة كتب', story: 'كتابة قصص', bot: 'بوت تليجرام', website: 'إنشاء مواقع' };

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function showApp(ok) {
  document.getElementById('loginBox').style.display = ok ? 'none' : 'block';
  document.getElementById('app').style.display = ok ? 'block' : 'none';
  document.getElementById('outBtn').style.display = ok ? 'inline-flex' : 'none';
}

async function load() {
  DATA = await api('/admin/data', { token: AT });
  render();
  showApp(true);
}

function render() {
  const subs = DATA.subs || [], orders = DATA.orders || [], clients = DATA.clients || [];

  document.getElementById('kNew').textContent = fmtNum(orders.filter(o => o.status === 'new').length);
  document.getElementById('kWorking').textContent = fmtNum(orders.filter(o => o.status === 'working').length);
  document.getElementById('kDone').textContent = fmtNum(orders.filter(o => o.status === 'delivered').length);

  const q = (document.getElementById('orderSearch') && document.getElementById('orderSearch').value || '').trim().toLowerCase();
  const f = (document.getElementById('orderFilter') && document.getElementById('orderFilter').value) || 'all';
  const shown = orders.filter(o => (f === 'all' || o.status === f) && (!q || (o.title || '').toLowerCase().includes(q) || (o.clientPhone || '').includes(q) || (o.clientName || '').toLowerCase().includes(q)));
  document.getElementById('ordersBody').innerHTML = shown.length ? shown.map(o => {
    const st = ORD_ST[o.status] || { t: o.status, c: 'off' };
    const acts = [];
    (o.files || []).forEach((f, i) => acts.push('<a class="btn btn-ghost btn-sm" target="_blank" href="/api/download?t=' + encodeURIComponent(f.token) + '">ملف ' + (i + 1) + '</a>'));
    if (o.status !== 'delivered') acts.push('<button class="btn btn-primary btn-sm" data-act="deliver" data-id="' + o.id + '">رفع التسليم</button>');
    if (o.status === 'new') acts.push('<button class="btn btn-ghost btn-sm" data-act="working" data-id="' + o.id + '">بدء التنفيذ</button>');
    if (o.status === 'delivered' && o.dlToken) acts.push('<button class="btn btn-ghost btn-sm" data-act="copy" data-token="' + esc(o.dlToken) + '">نسخ لينك</button>');
    acts.push('<button class="btn btn-ghost btn-sm" data-act="del" data-kind="order" data-id="' + o.id + '">حذف</button>');
    return '<tr><td><b>' + esc(o.title) + '</b><div class="m muted" style="max-width:320px">' + esc((o.desc || '').slice(0, 140)) + '</div></td>' +
      '<td>' + esc(o.clientName) + '<div class="m muted mono">' + esc(o.clientPhone) + '</div></td>' +
      '<td>' + esc(SVC[o.service] || o.service) + '</td>' +
      '<td><span class="status ' + st.c + '">' + st.t + '</span></td>' +
      '<td class="muted" style="font-size:12.5px">' + fmtDateTime(o.createdAt) + '</td>' +
      '<td><div style="display:flex;gap:6px;flex-wrap:wrap">' + acts.join('') + '</div></td></tr>';
  }).join('') : '<tr><td colspan="6" class="empty">مفيش طلبات لسه.</td></tr>';

  document.getElementById('kPending').textContent = fmtNum(subs.filter(s => s.status === 'pending').length);
  document.getElementById('kActive').textContent = fmtNum(subs.filter(s => s.status === 'active').length);
  document.getElementById('kRevenue').innerHTML = fmtNum(subs.filter(s => s.status === 'active').reduce((a, s) => a + Number(s.amount || 0), 0)) + ' <small>ج.م</small>';

  document.getElementById('subsBody').innerHTML = subs.length ? subs.map(s => {
    const st = SUB_ST[s.status] || { t: s.status, c: 'off' };
    const acts = [];
    if (s.status === 'pending') {
      acts.push('<button class="btn btn-primary btn-sm" data-act="confirm" data-id="' + s.id + '">تأكيد الدفع</button>');
      acts.push('<button class="btn btn-ghost btn-sm" data-act="reject" data-id="' + s.id + '">رفض</button>');
    }
    if (s.payment && s.payment.screenshot) acts.push('<a class="btn btn-ghost btn-sm" target="_blank" href="/api/download?t=' + encodeURIComponent(s.payment.screenshot) + '">صورة التحويل</a>');
    return '<tr><td><b>' + esc(s.clientName) + '</b><div class="m muted mono">' + esc(s.clientPhone) + '</div></td>' +
      '<td>' + esc(s.planName) + '<div class="m muted">' + fmtNum(s.used) + '/' + fmtNum(s.count) + ' طلب</div></td>' +
      '<td class="num">' + fmtNum(s.amount) + '</td>' +
      '<td class="mono">' + esc(s.payment && s.payment.ref ? s.payment.ref : '—') + '</td>' +
      '<td><span class="status ' + st.c + '">' + st.t + '</span></td>' +
      '<td class="muted" style="font-size:12.5px">' + fmtDateTime(s.createdAt) + '</td>' +
      '<td><div style="display:flex;gap:6px;flex-wrap:wrap">' + acts.join('') + '</div></td></tr>';
  }).join('') : '<tr><td colspan="7" class="empty">مفيش اشتراكات لسه.</td></tr>';

  document.getElementById('usersBody').innerHTML = clients.length ? clients.map(c => {
    const n = subs.filter(s => s.clientPhone === c.phone).length;
    return '<tr><td><b>' + esc(c.name) + '</b></td><td class="mono">' + esc(c.phone) + '</td><td class="mono">' + esc(c.email || '—') + '</td>' +
      '<td class="muted" style="font-size:12.5px">' + fmtDateTime(c.createdAt) + ' · ' + n + ' اشتراك</td>' +
      '<td><button class="btn btn-ghost btn-sm" data-act="block" data-phone="' + esc(c.phone) + '" data-blocked="' + (c.blocked ? '1' : '0') + '">' + (c.blocked ? 'إلغاء الإيقاف' : 'إيقاف الحساب') + '</button></td></tr>';
  }).join('') : '<tr><td colspan="5" class="empty">مفيش مستخدمين لسه.</td></tr>';

  const st = DATA.settings || {};
  document.getElementById('wallet').value = st.wallet || '';
  const ss = st.secretsSet || {};
  const mark = (id, on, label) => { const el = document.getElementById(id); if (el) { el.value = ''; el.placeholder = on ? (label + ' — محفوظ بالفعل، سيبه فاضي لو مش عايز تغييره') : label; } };
  mark('callmebotKey', ss.callmebot, 'مفتاح CallMeBot');
  mark('tgToken', ss.telegram, 'توكن بوت تيليجرام');
  mark('resendKey', ss.resend, 'مفتاح Resend');
  document.getElementById('tgChat').value = st.tgChat || '';
  document.getElementById('fromEmail').value = st.fromEmail || '';
  document.getElementById('ownerEmail').value = st.ownerEmail || '';
  document.getElementById('ownerPhone').value = st.ownerPhone || '';
  (st.plans || []).forEach(p => {
    const pe = document.getElementById('p_' + p.id), ce = document.getElementById('c_' + p.id), de = document.getElementById('d_' + p.id);
    if (pe) pe.value = p.price; if (ce) ce.value = p.count; if (de) de.value = p.days;
  });

  const ct = DATA.content || {};
  document.getElementById('heroTitle').value = ct.heroTitle || '';
  document.getElementById('heroSub').value = ct.heroSub || '';
  document.getElementById('servicesIntro').value = ct.servicesIntro || '';
  document.getElementById('servicesEditor').innerHTML = (ct.services || []).map((s, i) =>
    '<div class="item" style="display:block"><div class="field" style="margin-bottom:8px"><label>اسم الخدمة</label><input class="input" data-svc="' + i + '" data-k="name" value="' + esc(s.name) + '"></div>' +
    '<div class="field" style="margin-bottom:0"><label>الوصف</label><input class="input" data-svc="' + i + '" data-k="desc" value="' + esc(s.desc) + '"></div></div>'
  ).join('');
}

function pickFile() {
  return new Promise(resolve => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.pdf,.doc,.docx,.zip,image/*,.txt';
    inp.onchange = () => resolve(inp.files && inp.files[0]);
    inp.click();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  try {
    const hp = new URLSearchParams((location.hash || '').replace(/^#/, ''));
    const ht = hp.get('token');
    if (ht) { localStorage.setItem('mk_admin', ht); history.replaceState(null, '', location.pathname); }
    if (location.search.indexOf('notowner') > -1) setTimeout(() => toast('الحساب ده مش حساب المالك.'), 400);
  } catch (e) {}
  AT = localStorage.getItem('mk_admin') || null;
  if (AT) load().catch(() => { AT = null; localStorage.removeItem('mk_admin'); showApp(false); });
  else showApp(false);

  document.getElementById('otpForm').addEventListener('submit', async ev => {
    ev.preventDefault();
    const err = document.getElementById('lerr'); err.classList.remove('show');
    const email = document.getElementById('email').value.trim().toLowerCase();
    if (!email) { err.textContent = 'اكتب إيميل المالك.'; err.classList.add('show'); return; }
    const btn = document.getElementById('sendBtn'); btn.disabled = true; btn.textContent = 'جاري الإرسال…';
    try {
      const res = await api('/admin/otp', { method: 'POST', body: { email: email } });
      EMAIL = email;
      document.getElementById('codeField').style.display = 'block';
      document.getElementById('verifyBtn').style.display = 'block';
      document.getElementById('channelHint').textContent = res.channel === 'whatsapp'
        ? 'الكود اتبعت على واتساب الرقم المسجّل. صالح 10 دقايق.'
        : 'الكود اتبعت على تيليجرام الرقم المسجّل (خطة بديلة لواتساب). صالح 10 دقايق.';
      document.getElementById('code').focus();
      toast('تم إرسال كود التحقق.');
    } catch (e) { err.textContent = e.message; err.classList.add('show'); }
    finally { btn.disabled = false; btn.textContent = 'إرسال كود تحقق جديد'; }
  });

  document.getElementById('verifyBtn').addEventListener('click', async () => {
    const err = document.getElementById('lerr'); err.classList.remove('show');
    const code = document.getElementById('code').value.replace(/\D/g, '');
    const btn = document.getElementById('verifyBtn'); btn.disabled = true; btn.textContent = 'جاري التحقق…';
    try {
      const res = await api('/admin/verify', { method: 'POST', body: { email: EMAIL, code: code } });
      AT = res.token; localStorage.setItem('mk_admin', AT);
      await load();
    } catch (e) { err.textContent = e.message; err.classList.add('show'); }
    finally { btn.disabled = false; btn.textContent = 'دخول'; }
  });

  document.getElementById('outBtn').addEventListener('click', () => { AT = null; localStorage.removeItem('mk_admin'); showApp(false); });

  document.getElementById('orderSearch').addEventListener('input', () => { if (DATA) render(); });
  document.getElementById('orderFilter').addEventListener('change', () => { if (DATA) render(); });

  document.getElementById('tabs').addEventListener('click', ev => {
    const b = ev.target.closest('.tab'); if (!b) return;
    document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === b));
    ['orders', 'subs', 'users', 'prices', 'content', 'settings'].forEach(t => {
      document.getElementById('tab-' + t).style.display = t === b.dataset.tab ? 'block' : 'none';
    });
  });

  document.body.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, id = b.dataset.id;
    try {
      if (act === 'copy') { copyText(location.origin + '/api/download?t=' + encodeURIComponent(b.dataset.token), 'تم نسخ لينك التحميل'); return; }
      if (act === 'confirm') { b.disabled = true; await api('/admin/confirm', { method: 'POST', token: AT, body: { subId: id } }); toast('تم تأكيد الدفع وتفعيل الاشتراك.'); await load(); return; }
      if (act === 'reject') { if (!confirm('متأكد من رفض الاشتراك؟')) return; b.disabled = true; await api('/admin/reject', { method: 'POST', token: AT, body: { subId: id } }); toast('تم رفض الاشتراك.'); await load(); return; }
      if (act === 'del') {
        if (!confirm('متأكد من الحذف؟')) return;
        await api('/admin/delete', { method: 'POST', token: AT, body: { kind: b.dataset.kind, id: id } });
        toast('تم الحذف.'); await load(); return;
      }
      if (act === 'working') { b.disabled = true; await api('/admin/order-status', { method: 'POST', token: AT, body: { orderId: id, status: 'working' } }); await load(); return; }
      if (act === 'block') {
        const blocked = b.dataset.blocked === '1';
        await api('/admin/client', { method: 'POST', token: AT, body: { phone: b.dataset.phone, blocked: !blocked } });
        await load(); return;
      }
      if (act === 'deliver') {
        const f = await pickFile(); if (!f) return;
        if (f.size > 4 * 1024 * 1024) { toast('الملف أكبر من 4 ميجا.'); return; }
        b.disabled = true; b.textContent = 'جاري الرفع…';
        const b64 = await fileToBase64(f);
        await api('/admin/deliver', { method: 'POST', token: AT, body: { orderId: id, fileName: f.name, fileBase64: b64 } });
        toast('تم رفع الملف وتسليمه للعميل.');
        await load();
        return;
      }
    } catch (e) { toast(e.message); b.disabled = false; }
  });

  document.getElementById('savePrices').addEventListener('click', async () => {
    const plans = ['monthly', 'quarter', 'half', 'yearly'].map(id => ({
      id: id,
      price: Number(document.getElementById('p_' + id).value) || 0,
      count: Number(document.getElementById('c_' + id).value) || 0,
      days: Number(document.getElementById('d_' + id).value) || 0
    }));
    try {
      await api('/admin/settings', { method: 'POST', token: AT, body: { plans: plans, wallet: document.getElementById('wallet').value.trim(), walletName: '', ownerEmail: document.getElementById('ownerEmail').value.trim(), ownerPhone: document.getElementById('ownerPhone').value.trim() } });
      toast('تم حفظ الأسعار.');
      await load();
    } catch (e) { toast(e.message); }
  });

  document.getElementById('saveSettings').addEventListener('click', async () => {
    try {
      const payload = {
        wallet: document.getElementById('wallet').value.trim(),
        walletName: '',
        ownerEmail: document.getElementById('ownerEmail').value.trim(),
        ownerPhone: document.getElementById('ownerPhone').value.trim(),
        tgChat: document.getElementById('tgChat').value.trim(),
        fromEmail: document.getElementById('fromEmail').value.trim(),
        plans: (DATA.settings.plans || []).map(p => ({ id: p.id, price: p.price, count: p.count, days: p.days }))
      };
      ['callmebotKey', 'tgToken', 'resendKey'].forEach(id => { const v = document.getElementById(id).value.trim(); if (v) payload[id] = v; });
      await api('/admin/settings', { method: 'POST', token: AT, body: payload });
      toast('تم حفظ الإعدادات.');
      await load();
    } catch (e) { toast(e.message); }
  });

  document.getElementById('saveContent').addEventListener('click', async () => {
    const services = (DATA.content.services || []).map((s, i) => {
      const nameEl = document.querySelector('[data-svc="' + i + '"][data-k="name"]');
      const descEl = document.querySelector('[data-svc="' + i + '"][data-k="desc"]');
      return { id: s.id, name: nameEl ? nameEl.value : s.name, desc: descEl ? descEl.value : s.desc };
    });
    try {
      await api('/admin/content', { method: 'POST', token: AT, body: {
        heroTitle: document.getElementById('heroTitle').value,
        heroSub: document.getElementById('heroSub').value,
        servicesIntro: document.getElementById('servicesIntro').value,
        services: services
      } });
      toast('تم حفظ المحتوى.');
      await load();
    } catch (e) { toast(e.message); }
  });
});
