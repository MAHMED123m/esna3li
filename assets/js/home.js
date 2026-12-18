/* home: sync hero + plans from settings */
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const c = await api('/config');
    if (c.content) {
      if (c.content.heroTitle) document.getElementById('heroTitle').textContent = c.content.heroTitle;
      if (c.content.heroSub) document.getElementById('heroSub').textContent = c.content.heroSub;
      if (c.content.servicesIntro) document.getElementById('servicesIntro').textContent = c.content.servicesIntro;
    }
    if (Array.isArray(c.services) && c.services.length) {
      const icons = {
        research: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M8.5 8h6M8.5 12h4"/>',
        summary: '<path d="M4 6h16M4 11h11M4 16h7"/>',
        book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z"/><path d="M8 7h6"/>',
        story: '<path d="M12 3l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.4l6.1-.8z"/>',
        bot: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 12h6M7 15h3"/><path d="M16.5 9.5l1.5 1.5-1.5 1.5"/>',
        website: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18"/><path d="M7 14h6"/>'
      };
      const grid = document.getElementById('servicesGrid');
      grid.innerHTML = c.services.map(s => {
        const p = icons[s.id] || '<circle cx="12" cy="12" r="8"/>';
        return '<article class="card feature reveal"><div class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg></div><h3>' + esc(s.name) + '</h3><p>' + esc(s.desc) + '</p></article>';
      }).join('');
      grid.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
    }
    if (Array.isArray(c.plans)) {
      document.querySelectorAll('.plan').forEach((card, i) => {
        const p = c.plans[i]; if (!p) return;
        const amt = card.querySelector('.amt'); if (amt) amt.textContent = fmtNum(p.price);
        const cnt = card.querySelector('.plan-count');
        if (cnt) cnt.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v18H6.5A2.5 2.5 0 0 1 4 18.5z"/></svg>' + fmtNum(p.count) + ' طلب';
        const per = card.querySelector('.plan-per'); if (per) per.textContent = 'لمدة ' + p.days + ' يوم';
      });
    }
  } catch (e) { /* keep static copy */ }
});

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
