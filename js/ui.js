// Small helpers shared by every screen: safe text, time formatting, button attributes.

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

// Attributes that make an element clickable through the single click handler in main.js.
export const act = (name, arg = '') => `data-act="${esc(name)}" data-arg="${esc(arg)}" data-k="${esc(name)}:${esc(arg)}"`;

export function clock(min) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return { h: `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`, ap: h < 12 ? 'am' : 'pm' };
}
export const fmt = (min) => { const c = clock(min); return `${c.h} ${c.ap}`; };

export function dur(min) {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  if (!h) return `${m}m`;
  return m % 60 ? `${h}h ${String(m % 60).padStart(2, '0')}m` : `${h}h`;
}

export function countdown(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function dateLabel(ymd, opts = { weekday: 'long', day: 'numeric', month: 'long' }) {
  return new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(new Date(Date.UTC(ymd.y, ymd.m - 1, ymd.d)));
}

export const toTimeInput = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
export const fromTimeInput = (v) => { const [h, m] = String(v).split(':').map(Number); return (h || 0) * 60 + (m || 0); };

// A row of pick-one or pick-many buttons.
export function chips(name, options, selected, { hint = false } = {}) {
  const on = (id) => (Array.isArray(selected) ? selected.includes(id) : selected === id);
  return `<div class="chips${hint ? ' chips-tall' : ''}">${options.map((o) => `
    <button type="button" class="chip" ${act(name, o.id)} aria-pressed="${on(o.id)}">
      <span>${esc(o.label)}</span>${hint && o.hint ? `<small>${esc(o.hint)}</small>` : ''}
    </button>`).join('')}</div>`;
}

export function refCard(ref) {
  if (!ref) return '';
  return `<blockquote class="ref"><p>${esc(ref.text)}</p><footer><a href="${esc(ref.url)}" target="_blank" rel="noopener">${esc(ref.source)}</a></footer></blockquote>`;
}
