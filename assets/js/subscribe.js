/* subscribe flow */
let CFG = null;
let order = null; // {subId, code, plan}

const PLAN_FALLBACK = {
  monthly: { id: 'monthly', name: 'شهري', price: 300, count: 5, days: 30 },
  quarter: { id: 'quarter', name: '3 شهور', price: 700, count: 12, days: 90 },
  half: { id: 'half', name: '6 شهور', price: 1100, count: 25, days: 180 },
  yearly: { id: 'yearly', name: 'سنة', price: 1900, count: 60, days: 365 }
};

function show(id) {
  ['step1', 'step2', 'step3', 'done'].forEach(s => { const el = document.getElementById(s); if (el) el.style.display = s === id ? 'block' : 'none'; });
  const map = { step1: 1, step2: 2, step3: 3, done: 3 };
  const cur = map[id];
  [1, 2, 3].forEach(n => {
    const sb = document.getElementById('sb' + n);
    if (!sb) return;
    sb.classList.toggle('active', n === cur);
    sb.classList.toggle('done', n < cur);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function planOf(id) {
  if (CFG && CFG.plans) { const p = CFG.plans.find(p => p.id === id); if (p) return p; }
  return PLAN_FALLBACK[id] || PLAN_FALLBACK.quarter;
}

function renderPicker() {
  const picker = document.getElementById('planPicker');
  if (!picker || !CFG || !CFG.plans) return;
  const sel = (picker.querySelector('input:checked') || {}).value || 'quarter';
  picker.innerHTML = CFG.plans.map((p, i) => `
    <label class="pick-card"><input type="radio" name="plan" value="${p.id}" ${p.id === sel ? 'checked' : ''}>
      <span class="pick-inner">
        <span><span class="pn">${p.name}${p.badge ? ` <span class="status active" style="margin-inline-start:6px">${p.badge}</span>` : ''}</span>
        <span class="pd">${p.count} ملخص · ${p.days} يوم</span></span>
        <span class="pp num">${fmtNum(p.price)} <small>ج.م</small></span>
      </span>
    </label>`).join('');
}

async function loadConfig() {
  try { CFG = await api('/config'); } catch (e) { CFG = null; }
  renderPicker();
  const w = document.getElementById('walletVal');
  const note = document.getElementById('walletNote');
  if (CFG && CFG.wallet) { w.textContent = CFG.wallet; note.style.display = 'none'; }
  else { w.textContent = '—'; note.style.display = 'block'; }
}

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search);
  const pre = params.get('plan');
  if (pre) {
    const r = document.querySelector(`input[name="plan"][value="${pre}"]`);
    if (r) r.checked = true;
  }
  loadConfig();

  document.getElementById('btnTo2').addEventListener('click', () => show('step2'));
  document.getElementById('back1').addEventListener('click', () => show('step1'));
  document.getElementById('back2').addEventListener('click', () => show('step2'));

  document.getElementById('form2').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const err = document.getElementById('err2');
    err.classList.remove('show');
    const name = document.getElementById('name').value.trim();
    const phone = document.getElementById('phone').value.replace(/[^\d+]/g, '');
    const email = document.getElementById('email').value.trim();
    const notes = document.getElementById('notes').value.trim();
    const planId = (document.querySelector('input[name="plan"]:checked') || {}).value || 'quarter';
    if (name.length < 3) { err.textContent = 'اكتب اسمك بشكل صحيح.'; err.classList.add('show'); return; }
    if (!/^01\d{9}$/.test(phone.replace(/^\+?20/, '0'))) { err.textContent = 'اكتب رقم واتساب مصري صحيح، مثال: 01012345678'; err.classList.add('show'); return; }
    const btn = document.getElementById('btnTo3');
    btn.disabled = true; btn.textContent = 'جاري التسجيل…';
    try {
      const res = await api('/subscribe', { method: 'POST', body: { planId, name, phone, email, notes } });
      order = { subId: res.subId, subToken: res.subToken || '', code: res.code, plan: res.plan };
      document.getElementById('payPlan').textContent = res.plan.name;
      document.getElementById('payCount').textContent = res.plan.count + ' ملخص';
      document.getElementById('payAmount').textContent = fmtNum(res.plan.price) + ' ج.م';
      show('step3');
    } catch (e) {
      err.textContent = e.message; err.classList.add('show');
    } finally {
      btn.disabled = false; btn.textContent = 'التالي: الدفع';
    }
  });

  const shot = document.getElementById('shot');
  shot.addEventListener('change', () => {
    const f = shot.files && shot.files[0];
    const chip = document.getElementById('shotName');
    if (!f) { chip.style.display = 'none'; return; }
    if (f.size > 4 * 1024 * 1024) { toast('الصورة أكبر من 4 ميجا، اختار صورة أصغر.'); shot.value = ''; chip.style.display = 'none'; return; }
    chip.textContent = 'تم اختيار: ' + f.name;
    chip.style.display = 'inline-flex';
  });

  document.getElementById('form3').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const err = document.getElementById('err3');
    err.classList.remove('show');
    const ref = document.getElementById('ref').value.trim();
    const f = shot.files && shot.files[0];
    if (!ref && !f) { err.textContent = 'اكتب رقم عملية التحويل أو ارفع صورة التحويل.'; err.classList.add('show'); return; }
    const btn = document.getElementById('btnConfirm');
    btn.disabled = true; btn.textContent = 'جاري التأكيد…';
    try {
      let screenshot = null;
      if (f) screenshot = await fileToBase64(f);
      await api('/payment', { method: 'POST', body: { subId: order.subId, subToken: order.subToken, ref, screenshot } });
      document.getElementById('codeOut').textContent = order.code;
      show('done');
      document.getElementById('copyCode').addEventListener('click', () => copyText(order.code, 'تم نسخ كود الدخول'));
      try { localStorage.setItem('mk_pending_phone', document.getElementById('phone').value.trim()); } catch (e) {}
    } catch (e) {
      err.textContent = e.message; err.classList.add('show');
    } finally {
      btn.disabled = false; btn.textContent = 'تأكيد الطلب';
    }
  });

  document.getElementById('copyWallet').addEventListener('click', () => {
    const v = document.getElementById('walletVal').textContent.trim();
    if (v && v !== '—') copyText(v, 'تم نسخ رقم المحفظة');
    else toast('رقم المحفظة لم يُضف بعد.');
  });
});
