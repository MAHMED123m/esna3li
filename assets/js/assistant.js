/* assistant chat */
let CT = null, SENDING = false;
const box = () => document.getElementById('chatBox');
function bubble(role, text) {
  const el = document.createElement('div');
  el.className = 'msg ' + (role === 'user' ? 'me' : 'bot');
  el.innerHTML = '<div class="av">' + (role === 'user' ? 'أنا' : 'AI') + '</div><div class="b"></div>';
  el.querySelector('.b').textContent = text;
  box().appendChild(el);
  box().scrollTop = box().scrollHeight;
}
function typing(on) {
  let t = document.getElementById('typing');
  if (on) {
    if (t) return;
    t = document.createElement('div'); t.id = 'typing'; t.className = 'msg bot';
    t.innerHTML = '<div class="av">AI</div><div class="b"><div class="typing"><i></i><i></i><i></i></div></div>';
    box().appendChild(t); box().scrollTop = box().scrollHeight;
  } else if (t) t.remove();
}
async function send(text) {
  if (!text || SENDING) return;
  SENDING = true;
  bubble('user', text);
  document.getElementById('msg').value = '';
  typing(true);
  try {
    const res = await api('/chat', { method: 'POST', token: CT, body: { text } });
    typing(false);
    bubble('assistant', res.reply);
    if (res.orderId) toast('تم إنشاء الطلب في حسابك.');
  } catch (e) {
    typing(false);
    bubble('assistant', e.message);
    if (e.status === 401) { localStorage.removeItem('mk_token'); setTimeout(() => location.href = '/account.html', 1200); }
  } finally { SENDING = false; }
}
document.addEventListener('DOMContentLoaded', async () => {
  CT = localStorage.getItem('mk_token');
  if (!CT) {
    document.getElementById('chatWrap').style.display = 'block';
    document.getElementById('chatIn').style.display = 'block';
    bubble('assistant', 'اكتب طلبك على طول — الشات ده للطلبات مش للكلام ولا للمعلومات العامة.\nسجّل دخولك الأول (بحساب جوجل أو رقم واتساب) وأنا أبدأ أجهّز طلبك.');
    const n = document.getElementById('needLogin');
    if (n) { n.style.display = 'block'; }
    const mi = document.getElementById('msg');
    if (mi) { mi.disabled = true; mi.placeholder = 'سجّل الدخول الأول'; }
    const sb = document.getElementById('send'); if (sb) sb.disabled = true;
    return;
  }
  document.getElementById('chatWrap').style.display = 'block';
  document.getElementById('chatIn').style.display = 'block';
  try {
    const h = await api('/chat/history', { token: CT });
    if (h.messages && h.messages.length) h.messages.forEach(m => bubble(m.role, m.text));
    else bubble('assistant', 'اكتب طلبك على طول — الشات ده للطلبات مش للكلام ولا للمعلومات العامة.\nالخدمات: تلخيص كتاب، بحث علمي، كتابة كتاب، كتابة قصة، بوت تليجرام، موقع.');
  } catch (e) {
    if (e.status === 401) { document.getElementById('needLogin').style.display = 'block'; document.getElementById('chatWrap').style.display = 'none'; document.getElementById('chatIn').style.display = 'none'; return; }
    bubble('assistant', 'مش قادر أحمّل المحادثة دلوقتي. جرّب تبعت رسالة.');
  }
  document.getElementById('send').addEventListener('click', () => send(document.getElementById('msg').value.trim()));
  document.getElementById('msg').addEventListener('keydown', ev => {
    if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); send(ev.target.value.trim()); }
  });
  document.getElementById('chips').addEventListener('click', ev => {
    const b = ev.target.closest('[data-t]'); if (b) send(b.dataset.t);
  });
});
