'use strict';
/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const TODAY = ymd(new Date());
const MONTHS = ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień'];
const MONTHS_GEN = ['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];
const DOW = ['pon','wt','śr','czw','pt','sob','nd'];
const DOW_LONG = ['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'];
const fmtShort = s => { if (!s) return ''; const d = parseYmd(s); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`; };
const fmtDay = s => { const d = parseYmd(s); return `${DOW_LONG[d.getDay()]}, ${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`; };
const fmtTs = ts => { const d = new Date(ts); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const initials = s => (s || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const shiftMonth = (mk, n) => { const [y, m] = mk.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
const monthLabel = mk => { const [y, m] = mk.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
const mondayOf = s => { const d = parseYmd(s); return ymd(addDays(d, -((d.getDay() + 6) % 7))); };
function weeksOfMonth(mk) {
  const [y, m] = mk.split('-').map(Number);
  const first = new Date(y, m - 1, 1), last = new Date(y, m, 0);
  let d = addDays(first, -((first.getDay() + 6) % 7)); const out = [];
  while (d <= last) { out.push(ymd(d)); d = addDays(d, 7); }
  return out;
}
const weekRange = mon => { const s = parseYmd(mon), e = addDays(s, 6); return `${s.getDate()}.${pad(s.getMonth() + 1)} – ${e.getDate()}.${pad(e.getMonth() + 1)}`; };
const weekNo = (mon, mk) => weeksOfMonth(mk).indexOf(mon) + 1;
// termin z planu (dzień albo tydzień) i faktyczna data publikacji, gdy różni się od planu
const planLabel = p => p.date ? fmtShort(p.date) + (p.time ? ' ' + p.time : '')
  : p.week ? `Tydzień ${weekNo(p.week, postMonth(p)) || ''} (${weekRange(p.week)})` : 'rezerwa';
function pubShift(p) {
  if (!p.published || !p.publishedAt) return '';
  const d = parseYmd(p.publishedAt);
  if (p.date) {
    const n = Math.round((d - parseYmd(p.date)) / 864e5), a = Math.abs(n);
    return n ? `${a} ${a === 1 ? 'dzień' : 'dni'} ${n > 0 ? 'po planie' : 'przed planem'}` : '';
  }
  if (p.week) { const s = parseYmd(p.week); return d < s ? 'przed planowanym tygodniem' : d > addDays(s, 6) ? 'po planowanym tygodniu' : ''; }
  return 'spoza planu (rezerwa)';
}
const pkey = s => String(s || '').toUpperCase().replace(/Ł/g, 'L').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9]/g, '');
const sentence = s => { s = String(s || '').trim(); return s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s; };

const ICON = {
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="#d62976" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="#d62976"/></svg>',
  fb: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#1877f2"/><path d="M13.2 19v-6h2l.3-2.4h-2.3V9.2c0-.7.2-1.2 1.2-1.2h1.2V5.9a16 16 0 0 0-1.8-.1c-1.8 0-3 1.1-3 3.1v1.7h-2V13h2v6z" fill="#fff"/></svg>',
  li: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="4" fill="#0a66c2"/><path d="M7 10h2.2v7H7zM8.1 6.5a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6zM10.8 10h2.1v1c.3-.6 1.1-1.2 2.2-1.2 2.3 0 2.7 1.5 2.7 3.4V17h-2.2v-3.4c0-.8 0-1.9-1.2-1.9s-1.4.9-1.4 1.8V17h-2.2z" fill="#fff"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/></svg>',
  save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
};
const chIcons = p => `${p.meta ? ICON.ig + ICON.fb : ''}${p.li ? ICON.li : ''}`;
const chLabel = p => [p.meta && 'FB + IG', p.li && 'LinkedIn'].filter(Boolean).join(' · ');
const FORMATS = ['Post', 'Karuzela', 'Rolka', 'Relacja', 'Karuzela dokumentowa', 'Wideo', 'Artykuł', 'Zdjęcia + komentarz'];
const isReel = f => /rolk|reel|wideo|video|film/i.test(f || '');
const isStory = f => /relacj|story|stories/i.test(f || '');
const PILLAR_COLORS = ['#2563eb', '#059669', '#d97706', '#db2777', '#7c3aed', '#0891b2', '#65a30d', '#dc2626', '#475569', '#a16207'];
const APPROVAL = {
  draft:    { label: 'Szkic',         cls: 's-draft' },
  pending:  { label: 'Do akceptacji', cls: 's-pending' },
  accepted: { label: 'Zaakceptowany', cls: 's-ok' },
  changes:  { label: 'Do poprawy',    cls: 's-bad' },
};
const badge = a => `<span class="badge ${APPROVAL[a].cls}">${APPROVAL[a].label}</span>`;
const avatar = (c, size = 28) => c?.avatar
  ? `<span class="av" style="width:${size}px;height:${size}px"><img src="${esc(c.avatar)}" alt=""></span>`
  : `<span class="av" style="width:${size}px;height:${size}px;background:${esc(c?.color || '#999')};font-size:${Math.round(size * .4)}px">${esc(initials(c?.name))}</span>`;
function pillarOf(c, name) {
  if (!name || !c) return null; const k = pkey(name);
  return (c.pillars || []).find(p => pkey(p.name) === k) || null;
}
const pillarChip = (c, name) => name ? `<span class="pill" style="--pc:${esc(pillarOf(c, name)?.color || '#94a3b8')}" title="${esc(name)}">${esc(name)}</span>` : '';

function toast(msg, ms = 2600) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), ms);
}

/* ================= server (API) ================= */
// Panel klienta działa pod /p/<token> (bez logowania), panel agencji pod / (po zalogowaniu).
const PORTAL_TOKEN = (location.pathname.match(/^\/p\/([a-f0-9]{24,64})\/?$/) || [])[1] || null;
let me = null;  // zalogowana osoba z zespołu albo konto klienta
// konto klienta widzi tylko swój profil, bez rzeczy wewnętrznych agencji (serwer i tak ich nie wysyła)
const isClient = () => me?.role === 'client';
let notifs = { unread: 0, items: [], seenAt: 0 };  // powiadomienia od klientów (dzwonek)
let state = { clients: [], posts: [], months: {} };

async function api(method, url, body) {
  const opt = { method, credentials: 'same-origin', headers: {} };
  if (body instanceof FormData) opt.body = body;
  else if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
  const res = await fetch(url, opt);
  if (res.status === 401 && !PORTAL_TOKEN) { location.href = '/login'; throw new Error('Sesja wygasła – zaloguj się ponownie.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : `Błąd serwera (${res.status})`);
  return data;
}
function applyServerState(s) {
  const months = {};
  (s.months || []).forEach(m => { months[mkey(m.clientId, m.month)] = { weeks: m.weeks || {}, notes: m.notes || '' }; });
  state = { clients: s.clients || [], posts: (s.posts || []).map(p => ({ comments: [], media: [], ...p })), months };
}

// --- zapis: co chwilę wysyłamy na serwer tylko to, co zmieniło się od ostatniego zapisu ---
let snap = new Map();
const postKey = p => { const { comments, rev, ...rest } = p; return JSON.stringify(rest); };
function keysNow() {
  const m = new Map();
  state.clients.forEach(c => m.set('c:' + c.id, JSON.stringify(c)));
  state.posts.forEach(p => m.set('p:' + p.id, postKey(p)));
  Object.entries(state.months).forEach(([k, v]) => m.set('m:' + k, JSON.stringify(v)));
  return m;
}
const snapshotAll = () => { snap = keysNow(); };
function pendingChanges() {
  const cur = keysNow();
  if (cur.size !== snap.size) return true;
  for (const [k, v] of cur) if (snap.get(k) !== v) return true;
  return false;
}
let saveTimer, syncing = null, syncAgain = false;
function save(now) {
  if (PORTAL_TOKEN) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, now ? 0 : 500);
}
function setSyncStatus(kind, msg) {
  const el = $('#sync'); if (!el) return;
  el.dataset.kind = kind;
  el.textContent = kind === 'saving' ? 'Zapisywanie…' : kind === 'error' ? '⚠ Nie zapisano – ponawiam' : '✓ Zapisano';
  el.title = msg || '';
}
async function flush() {
  if (syncing) { syncAgain = true; return syncing; }
  const cur = keysNow();
  const body = { clients: [], posts: [], months: [], deleteClients: [], deletePosts: [], deleteMonths: [] };
  const split = k => [k.slice(0, 1), k.slice(2)];
  for (const [k, v] of cur) {
    if (snap.get(k) === v) continue;
    const [t, id] = split(k);
    if (t === 'c') body.clients.push(JSON.parse(v));
    else if (t === 'p') body.posts.push({ ...JSON.parse(v), rev: state.posts.find(x => x.id === id)?.rev || 0 });
    else { const [clientId, month] = id.split('|'); body.months.push({ ...JSON.parse(v), clientId, month }); }
  }
  for (const k of snap.keys()) {
    if (cur.has(k)) continue;
    const [t, id] = split(k);
    if (t === 'c') body.deleteClients.push(id);
    else if (t === 'p') body.deletePosts.push(id);
    else { const [clientId, month] = id.split('|'); body.deleteMonths.push({ clientId, month }); }
  }
  if (!Object.values(body).some(a => a.length)) return;
  setSyncStatus('saving');
  syncing = (async () => {
    try {
      const res = await api('POST', '/api/sync', body);
      for (const [k, v] of cur) if (snap.get(k) !== v) snap.set(k, v);
      for (const k of [...snap.keys()]) if (!cur.has(k)) snap.delete(k);
      Object.entries(res.revs).forEach(([id, rev]) => { const p = state.posts.find(x => x.id === id); if (p) p.rev = rev; });
      if (res.conflicts.length) {
        res.conflicts.forEach(sp => {
          const np = { comments: [], media: [], ...sp };
          const i = state.posts.findIndex(x => x.id === sp.id);
          if (i >= 0) state.posts[i] = np; else state.posts.push(np);
          snap.set('p:' + sp.id, postKey(np));
        });
        toast('Część treści zmieniono w międzyczasie (np. klient je zaakceptował). Wczytano aktualne wersje – sprawdź i popraw jeszcze raz.', 6000);
        if (!drawer) render();
      }
      setSyncStatus('ok');
    } catch (e) {
      setSyncStatus('error', e.message);
      toast('Nie udało się zapisać: ' + e.message, 5000);
      setTimeout(() => save(), 10000);
    } finally {
      syncing = null;
      if (syncAgain) { syncAgain = false; save(); }
    }
  })();
  return syncing;
}
async function reload(force) {
  // nie podmieniamy ekranu pod kimś, kto właśnie pisze albo ma otwarte okno
  // w module Grafiki odświeżenie przebudowałoby edytor razem z podglądem
  const zajety = () => !force && (drawer || modalOpen || lb || busyImport || route().name === 'studio' || route().tab === 'identyfikacja' || document.activeElement?.matches('input,textarea,select'));
  if (zajety()) return;
  if (PORTAL_TOKEN) { applyServerState(await api('GET', `/api/p/${PORTAL_TOKEN}`)); render(); return; }
  await flush();
  if (pendingChanges()) return;
  const s = await api('GET', '/api/state');
  // w czasie pobierania mogło się zacząć coś długiego (np. import paczki) – wtedy nie podmieniamy obiektów pod nim
  if (zajety() || pendingChanges()) return;
  me = s.user; notifs = s.notifications || notifs; applyServerState(s); snapshotAll(); render();
}
window.addEventListener('beforeunload', e => { if (!PORTAL_TOKEN && pendingChanges()) { flush(); e.preventDefault(); e.returnValue = ''; } });

/* ================= model helpers ================= */
const clientById = id => state.clients.find(c => c.id === id);
const postsOf = cid => state.posts.filter(p => p.clientId === cid);
const postMonth = p => p.date ? p.date.slice(0, 7) : p.month;
const postWeek = p => p.date ? mondayOf(p.date) : (p.week || '');
const sortKey = p => (p.date || (p.week ? p.week + '~' : '9999')) + (p.time || '') + String(p.order ?? 0).padStart(4, '0');
const sortPosts = arr => arr.slice().sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
const needsAttention = cid => postsOf(cid).filter(p => p.unread || p.approval === 'changes').length;
// ikonka „kopiuj” przy polu edytora (data-copy = nazwa pola albo 'full' – opis z CTA i hashtagami)
const cpBtn = (f, title = 'Kopiuj', text = '') => `<button type="button" class="cpy ${text ? 'txt' : ''}" data-copy="${f}" title="${title}">${ICON.copy}${text}</button>`;
const caption = (p, ch) => [ch === 'li' ? p.copyLi : p.copyMeta, p.cta, p.hashtags].filter(s => s && s.trim()).join('\n\n');
const shareUrl = c => `${location.origin}/p/${c.token}`;
const mkey = (cid, mk) => cid + '|' + mk;
const monthData = (cid, mk) => state.months[mkey(cid, mk)] || { weeks: {}, notes: '' };
const monthDataW = (cid, mk) => (state.months[mkey(cid, mk)] ||= { weeks: {}, notes: '' });
const lastComment = p => p.comments.filter(c => c.role !== 'sys').slice(-1)[0];
function newPost(o = {}) {
  const cid = o.clientId || state.clients[0]?.id;
  const date = o.date === undefined ? TODAY : o.date;
  return { id: uid(), clientId: cid, date, month: (date || TODAY).slice(0, 7), week: '', time: '', meta: true, li: false, format: 'Post', pillar: '', title: '',
    brief: '', copyMeta: '', copyLi: '', onGraphic: '', cta: '', hashtags: '', mentions: '', materialBrief: '', media: [], toConfirm: '',
    approval: 'pending', published: false, publishedAt: '', note: '', comments: [], unread: false, ...o };
}
function newClient(o = {}) {
  return { id: uid(), token: newToken(), name: 'Nowy klient', color: '#4f46e5', avatar: '', igHandle: '', fbName: '', liName: '', liFollowers: '',
    freq: '', tone: '', audience: '', strategy: '', strategyDoc: '', pillars: [], hashtags: '', drive: '', contact: '', notes: '', ...o };
}

// przycisk asystenta AI (ai.js) – pusty, gdy AI nie jest włączone
const aiUi = (...a) => typeof aiBtn === 'function' ? aiBtn(...a) : '';

/* ================= ui state ================= */
const ui = { month: TODAY.slice(0, 7), ch: 'all', st: 'all', q: '', full: false, portalFilter: 'all', portalView: 'list' };
let drawer = null;
let modalOpen = false, busyImport = false;
let imp = null;  // excel import state

/* ================= router ================= */
function route() {
  if (PORTAL_TOKEN) return { name: 'portal', token: PORTAL_TOKEN };
  const h = location.hash.replace(/^#\/?/, '').split('/');
  if (h[0] === 'k' && h[1]) {
    const tab = h[2] || 'plan';
    // edytor grafiki zajmuje cały ekran: #/k/<klient>/grafiki/nowy albo #/k/<klient>/grafiki/p/<projekt>
    if (tab === 'grafiki' && h[3]) return { name: 'studio', id: h[1], tab, did: h[3] === 'p' ? h[4] || '' : h[3] };
    return { name: 'client', id: h[1], tab };
  }
  if (h[0] === 'grafiki') return { name: 'old-studio' };
  return { name: 'dash' };
}
window.addEventListener('hashchange', () => { closeDrawer(true); render(); window.scrollTo(0, 0); });

function render() {
  const r = route();
  document.title = 'WIZme Social';
  if (r.name === 'portal') { $('#app').innerHTML = viewPortal(r.token); return; }
  // stary adres modułu Grafiki prowadzi do zakładki Grafiki klienta z systemem marki
  if (r.name === 'old-studio') { const c = state.clients.find(x => clientBrand(x)); location.replace(c ? `#/k/${c.id}/grafiki` : '#/'); return; }
  if (isClient() && ((r.name !== 'client' && r.name !== 'studio') || r.id !== me.clientId)) { location.replace(`#/k/${me.clientId}/plan`); return; }
  let body;
  if (r.name === 'client') {
    const c = clientById(r.id);
    body = c ? viewClient(c, r.tab) : `<div class="container"><div class="empty"><b>Nie znaleziono klienta</b><a href="#/">Wróć do pulpitu</a></div></div>`;
  } else if (r.name === 'studio') {
    const c = clientById(r.id);
    body = c && clientBrand(c) ? viewStudio(r, c) : `<div class="container"><div class="empty"><b>Ten klient nie ma systemu identyfikacji</b><a href="#/">Wróć do pulpitu</a></div></div>`;
  }
  else body = viewDash();
  $('#app').innerHTML = `<div class="shell">${viewSide(r)}<main class="main">${body}</main></div>`;
  if (r.name === 'studio') studioMounted();
}

/* ================= sidebar ================= */
function viewSide(r) {
  const clients = state.clients.map(c => {
    const n = needsAttention(c.id);
    return `<a href="#/k/${c.id}/${r.name === 'client' && (r.tab !== 'grafiki' || clientBrand(c)) ? r.tab : 'plan'}" class="${r.id === c.id ? 'active' : ''}">
      ${avatar(c, 22)}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.name)}</span>${n ? `<span class="cnt" title="Uwagi klienta / do poprawy">${n}</span>` : ''}</a>`;
  }).join('');
  return `<aside class="side">
    <div class="brand"><a href="#/" aria-label="Pulpit"><img src="/static/logo-wizme-white.png" alt="WIZme"><span class="app">Planer treści</span></a><span class="grow"></span>
      ${isClient() ? '' : `<button class="bell" data-act="notif" title="Powiadomienia od klientów">${ICON.bell}${notifs.unread ? `<span class="dot">${notifs.unread > 99 ? '99+' : notifs.unread}</span>` : ''}</button>`}</div>
    ${isClient() ? '' : `<nav class="nav"><a href="#/" class="${r.name === 'dash' ? 'active' : ''}">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>Pulpit</a></nav>`}
    <div class="nav-label">${isClient() ? 'Twoja firma' : 'Klienci'}</div>
    <div class="scroll"><nav class="nav">${clients || '<div class="small" style="padding:6px 12px;color:rgba(255,255,255,.5)">Brak klientów</div>'}</nav></div>
    <div class="foot">
      ${isClient() ? '' : `<button class="hi" data-act="import-xlsx">⤒ Importuj plan z Excela</button>
      <button data-act="new-client">＋ Dodaj klienta</button>`}
      ${me?.role === 'admin' ? '<button data-act="team">👥 Zespół i klienci</button>' : ''}
      <div class="me"><span class="av" style="width:34px;height:34px;font-size:14px;background:#5b3fb0">${esc(initials(me?.name))}</span>
        <span class="who" title="${esc(me?.email)}"><b>${esc(me?.name || '')}</b><span>${me?.role === 'admin' ? 'Administrator' : isClient() ? 'Konto klienta' : 'Zespół'}</span></span>
        <button data-act="password" title="Zmień hasło">🔑</button><a href="/logout" title="Wyloguj się">⎋</a></div>
      <div id="sync" class="sync" data-kind="ok">✓ Zapisano</div>
    </div>
  </aside>`;
}

/* ================= dashboard ================= */
function viewDash() {
  if (!state.clients.length) return `<div class="container"><div class="card" style="max-width:560px;margin:8vh auto 0"><div class="empty">
    <b>Witaj w Planerze treści 👋</b>Zacznij od dodania pierwszego klienta albo zaimportuj jego plan z Excela – klient i filary utworzą się same.
    <div class="row" style="justify-content:center;margin-top:16px"><button class="btn primary" data-act="import-xlsx">⤒ Importuj plan z Excela</button><button class="btn" data-act="new-client">＋ Dodaj klienta</button></div></div></div></div>`;
  const mk = TODAY.slice(0, 7);
  const monthPosts = state.posts.filter(p => postMonth(p) === mk);
  const week = ymd(addDays(new Date(), 7));
  const upcoming = sortPosts(state.posts.filter(p => p.date && p.date >= TODAY && p.date <= week && !p.published));
  const late = state.posts.filter(p => p.date && p.date < TODAY && !p.published && p.approval !== 'draft');
  const feedback = state.posts.filter(p => p.unread || p.approval === 'changes')
    .sort((a, b) => (lastComment(b)?.at || 0) - (lastComment(a)?.at || 0));
  const stat = (v, l, col) => `<div class="card stat"><div class="v" style="color:${col || 'inherit'}">${v}</div><div class="l">${l}</div></div>`;

  const cards = state.clients.map(c => {
    const ps = postsOf(c.id).filter(p => postMonth(p) === mk);
    const k = { draft: 0, pending: 0, accepted: 0, changes: 0 }; ps.forEach(p => k[p.approval]++);
    const pub = ps.filter(p => p.published).length; const tot = ps.length || 1;
    return `<div class="card ccard" data-go="#/k/${c.id}/plan">
      <div class="row">${avatar(c, 36)}<div class="grow"><div style="font-weight:650">${esc(c.name)}</div><div class="small muted">${ps.length} treści w tym miesiącu</div></div>
      ${needsAttention(c.id) ? `<span class="badge s-bad">${needsAttention(c.id)} uwag</span>` : ''}</div>
      <div class="bar"><i style="width:${k.accepted / tot * 100}%;background:#10b981"></i><i style="width:${k.pending / tot * 100}%;background:#f59e0b"></i><i style="width:${k.changes / tot * 100}%;background:#ef4444"></i><i style="width:${k.draft / tot * 100}%;background:#d1d5db"></i></div>
      <div class="mini"><span><b>${k.accepted}</b> zaakc.</span><span><b>${k.pending}</b> do akc.</span><span><b>${k.changes}</b> do popr.</span><span><b>${pub}</b> opubl.</span></div>
    </div>`;
  }).join('');

  const item = p => { const c = clientById(p.clientId); return `<div class="it" data-act="open-post" data-id="${p.id}">
    ${avatar(c, 26)}<div class="grow" style="min-width:0"><div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.title || 'Bez tytułu')}</div>
    <div class="small muted">${esc(c?.name)} · ${fmtShort(p.date)} ${esc(p.time)}</div></div>
    <span class="ch">${chIcons(p)}</span>${badge(p.approval)}</div>`; };
  const fItem = p => { const c = clientById(p.clientId); const lc = lastComment(p); return `<div class="it" data-act="open-post" data-id="${p.id}">
    ${p.unread ? '<span class="newdot"></span>' : ''}${avatar(c, 26)}<div class="grow" style="min-width:0"><div style="font-weight:600">${esc(p.title || 'Bez tytułu')} <span class="small muted">· ${esc(c?.name)}</span></div>
    <div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${lc ? `„${esc(lc.text)}” – ${esc(lc.author)}` : 'Oznaczono do poprawy'}</div></div>${badge(p.approval)}</div>`; };

  return `<div class="container">
    <div class="topbar"><div><h1>Dzień dobry 👋</h1><div class="muted">${fmtDay(TODAY)} · przegląd wszystkich klientów</div></div>
      <div class="grow"></div><button class="btn" data-act="import-xlsx">⤒ Importuj z Excela</button><button class="btn primary" data-act="new-post">＋ Nowa treść</button></div>
    <div class="stats">
      ${stat(monthPosts.length, 'treści w tym miesiącu')}
      ${stat(monthPosts.filter(p => p.approval === 'pending').length, 'czeka na akceptację klienta', 'var(--pending)')}
      ${stat(feedback.length, 'uwagi / do poprawy', 'var(--bad)')}
      ${stat(late.length, 'po terminie, nieopublikowane', late.length ? '#9a3412' : '')}
    </div>
    <div class="grid g2" style="margin-bottom:20px">
      <div class="card"><div class="card-h"><h3>Do publikacji w najbliższych 7 dniach</h3><span class="grow"></span><span class="small muted">${upcoming.length}</span></div>
        <div class="list">${upcoming.map(item).join('') || '<div class="empty small">Nic zaplanowanego na najbliższy tydzień</div>'}</div></div>
      <div class="card"><div class="card-h"><h3>Uwagi od klientów</h3><span class="grow"></span><span class="small muted">${feedback.length}</span></div>
        <div class="list">${feedback.map(fItem).join('') || '<div class="empty small">Brak nowych uwag 🎉</div>'}</div></div>
    </div>
    <h3 style="margin-bottom:12px">Klienci – ${monthLabel(mk).toLowerCase()}</h3>
    <div class="grid g3">${cards}<div class="card ccard" data-act="new-client" style="display:grid;place-items:center;color:var(--muted);min-height:120px;border-style:dashed">＋ Dodaj klienta</div></div>
  </div>`;
}

/* ================= linki do materiałów i moduł Grafiki (tylko panel agencji) ================= */
// Moduł Grafiki włącza się w profilu klienta (pole brand):
//  'plik' – własny system klienta z wgranego pliku system-social.json (wspólny układ dla każdego klienta),
//  'none' – wyłączony. Wbudowany system (app/marki, np. WIZme) dostaje tylko klient tej marki (po nazwie).
const brandList = () => studio.brands || [{ id: 'wizme', nazwa: 'WIZme' }];
const ownBrand = c => brandList().find(b => pkey(c.name).includes(pkey(b.nazwa)))?.id || '';
const clientBrand = c => c.brand === 'none' ? '' : c.brand === 'plik' ? (c.system ? 'k-' + c.id : '') : ownBrand(c);
// dawne pole „Folder z materiałami” pokazujemy jako pierwszy link, dopóki ktoś nie zmieni listy
const linksOf = c => c.links || (c.drive ? [{ name: 'Folder z materiałami', url: c.drive }] : []);
const safeUrl = u => /^https?:\/\//i.test(u) ? u : 'https://' + String(u).replace(/^[a-z][\w+.-]*:\/*/i, '');
// szybki dostęp pod nazwą klienta; edycja w zakładce „Profil, filary i ustawienia”
function linksBar(c) {
  const ls = linksOf(c).filter(l => l.url.trim());
  const edit = `#/k/${c.id}/profil`;
  return `<div class="links-bar"><span class="lb-l">${ICON.link} Linki</span>${ls.map(l => `<span class="lnk"><a href="${esc(safeUrl(l.url.trim()))}" target="_blank" rel="noopener" title="${esc(l.url)}">${esc(l.name || linkName(safeUrl(l.url.trim())))}</a></span>`).join('')}
    <a class="lnk-add" href="${edit}" data-go-links>${ls.length ? '✎ Edytuj' : '＋ Dodaj linki do materiałów'}</a></div>`;
}
function linksCard(c) {
  const rows = linksOf(c).map((l, i) => `<div class="lk-row">
      <input class="input" data-lfield="${i}.name" value="${esc(l.name)}" placeholder="Nazwa, np. Zdjęcia od klienta">
      <input class="input" data-lfield="${i}.url" value="${esc(l.url)}" placeholder="https://drive.google.com/…">
      ${l.url.trim() ? `<a class="btn sm ghost" href="${esc(safeUrl(l.url.trim()))}" target="_blank" rel="noopener" title="Otwórz">↗</a>` : '<span class="lk-sp"></span>'}
      <button class="btn sm ghost" data-act="link-del" data-i="${i}" title="Usuń link">✕</button></div>`).join('');
  return `<div class="card" id="links-card" style="grid-column:1/-1"><div class="card-h"><h3>Linki do materiałów</h3><span class="small muted">· tylko dla zespołu agencji, widać je pod nazwą klienta</span><span class="grow"></span><button class="btn sm" data-act="link-add">＋ Dodaj link</button></div>
    <div class="card-b">${rows || '<div class="small muted">Dysk Google, materiały od klienta, Canva, brief, księga znaku… Dodaj link, a będzie pod ręką na każdej zakładce klienta.</div>'}</div></div>`;
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act="link-add"], [data-act="link-del"]'); if (!el || PORTAL_TOKEN) return;
  const c = clientById(route().id); if (!c) return;
  const ls = linksOf(c).map(l => ({ ...l }));
  if (el.dataset.act === 'link-add') ls.push({ name: '', url: '' });
  else {
    const l = ls[+el.dataset.i];
    if ((l.name || l.url) && !confirm(`Usunąć link „${l.name || l.url}”?`)) return;
    ls.splice(+el.dataset.i, 1);
  }
  c.links = ls; c.drive = ''; save(); render();
  if (el.dataset.act === 'link-add') $$('[data-lfield$=".name"]').pop()?.focus();
});
document.addEventListener('input', e => {
  const t = e.target; if (!t.dataset.lfield) return;
  const c = clientById(route().id); if (!c) return;
  const [i, k] = t.dataset.lfield.split('.');
  c.links = linksOf(c).map(l => ({ ...l })); c.drive = '';
  c.links[+i][k] = t.value; save();
});
// po zmianie adresu odświeżamy przycisk „otwórz” i pasek linków
document.addEventListener('change', e => { if (e.target.dataset.lfield) rerenderKeepFocus(e.target, `[data-lfield="${e.target.dataset.lfield}"]`); });

function brandField(c) {
  const own = ownBrand(c), v = c.brand === 'plik' ? 'plik' : c.brand === 'none' || !own ? 'none' : own;
  const s = c.system;
  return `<div class="field"><label>Moduł Grafiki <span class="hint">· projekty w systemie identyfikacji marki, tylko dla zespołu</span></label>
    <select class="select" data-cfield="brand"><option value="none" ${v === 'none' ? 'selected' : ''}>Wyłączony</option>${own
      ? `<option value="${esc(own)}" ${v === own ? 'selected' : ''}>System identyfikacji ${esc(brandList().find(b => b.id === own).nazwa)} (wbudowany)</option>` : ''}
      <option value="plik" ${v === 'plik' ? 'selected' : ''}>Własny system klienta z pliku</option></select>
    ${v === 'plik' ? `<div class="sys-box">${s
      ? `<div><b>✓ ${esc(s.marka.nazwa)}</b> <span class="small muted">· plik ${esc(s.plik || '')}, wczytany ${fmtTs(s.wczytano)}</span></div>
         <div class="sys-kol">${['ciemny', 'jasny', 'akcent', 'tlo'].map(k => `<i style="background:${esc(s.kolory[k])}" title="${k} ${esc(s.kolory[k])}"></i>`).join('')}<span class="small muted">${esc(s.fonty.tytul.rodzina)} · ${esc(s.fonty.tekst.rodzina)}${s.fonty.akcent ? ` · akcent: ${esc(s.fonty.akcent)}` : ''} · wersja ${s.wersja || 1}</span></div>
         ${sysV2Preview(s)}${sysPaczka(s)}`
      : '<div class="small muted">Wgraj paczkę systemu identyfikacji (system-social-….zip) albo sam plik system-social.json. Wszyscy klienci mają ten sam układ pliku.</div>'}
      <div class="row wrap" style="gap:6px;margin-top:8px"><button class="btn sm" data-act="sys-upload">⤒ ${s ? 'Wgraj nową paczkę lub plik' : 'Wgraj paczkę lub plik'}</button>
        ${s ? `<button class="btn sm ghost" data-act="sys-download">⤓ Pobierz obecny${s.paczka ? ' (ZIP)' : ''}</button>` : ''}<a class="btn sm ghost" href="/marki/wspolny/wzor-system-social.json" download="wzor-system-social.json">Wzór pliku</a></div></div>` : ''}</div>`;
}
// paczka: warianty logo, tła, liczba zdjęć, wzorców i dokument
function sysPaczka(s) {
  const L = s.logoV2 || {}, logos = [];
  for (const w of ['podpis', 'sygnet']) for (const [m, ciemne] of [['naCiemnym', 1], ['naJasnym', 0], ['naZdjeciu', 1]]) if (L[w]?.[m]) logos.push(`<img class="${ciemne ? 'd' : ''}" src="${esc(L[w][m])}" title="${w} · ${m}" alt="">`);
  const tla = Object.entries(s.tla || {}).filter(([k, v]) => v && typeof v === 'object' && !Array.isArray(v)).flatMap(([k, v]) => ['pion', 'poziom'].filter(u => v[u]).map(u => `<img class="tl" src="${esc(v[u])}" title="tło ${k} · ${u}" alt="">`));
  const zd = (s.zdjecia || []).length, wz = (s.wzorce || []).length;
  if (!logos.length && !tla.length && !wz && !s.dokument) return '';
  return `${logos.length || tla.length ? `<div class="sys-pk">${logos.join('')}${tla.join('')}</div>` : ''}
    <div class="small muted" style="margin-top:6px">${[zd && `${zd} zdjęć`, wz && `${wz} wzorców`, (s.zasady || []).length && `${s.zasady.length} zasad`, L.uzycie && 'znaki według szablonów'].filter(Boolean).join(' · ')}${s.dokument ? ` · <a href="${esc(s.dokument)}" target="_blank" rel="noopener">dokument systemu (PDF)</a>` : ''}</div>`;
}
// v2: pełna paleta z nazwami i paski gradientów (CSS gradientu buduje system.js ze sprawdzonej struktury)
function sysV2Preview(s) {
  const pal = s.kolory.paleta || [], z = s.zlozone || {};
  const gr = Object.entries({ tloCiemne: 'Tło ciemne', tloJasne: 'Tło jasne', tloAkcent: 'Tło akcentu' }).filter(([k]) => z[k]);
  if (!pal.length && !gr.length && !z.cien && !s.tla) return '';
  if ((gr.length || z.cien) && !window.gradientSystemu && !sysV2Preview.loading) sysV2Preview.loading = loadScript('/marki/wspolny/system.js').then(render);
  const g = x => window.gradientSystemu ? esc(window.gradientSystemu(x)) : '#ddd';
  return `${pal.length ? `<div class="sys-pal">${pal.map(c => `<span title="${esc(c.rola)}"><i style="background:${esc(c.hex)}"></i>${esc(c.nazwa || c.hex)}<em>${esc(c.hex)}</em></span>`).join('')}</div>` : ''}
    ${gr.length || z.cien ? `<div class="sys-gr">${gr.map(([k, n]) => `<div><i style="background:${g(z[k])}"></i><span>${n}</span></div>`).join('')}${z.cien
      ? `<div><i style="background:linear-gradient(180deg,${z.cien.stopy.map(([a, p]) => `color-mix(in srgb, ${esc(z.cien.kolor)} ${Math.round(a * 100)}%, transparent) ${p}%`).join(',')}),repeating-conic-gradient(#ddd 0 25%,#fff 0 50%) 0 0/12px 12px"></i><span>Cień na zdjęciu</span></div>` : ''}</div>` : ''}
    ${s.tla?.dozwolone ? `<div class="small muted" style="margin-top:6px">Dozwolone tła: ${s.tla.dozwolone.join(', ')}</div>` : ''}`;
}
// wgranie pliku systemu: sprawdzenie układu, duże logo rastrowe trafia do /media, żeby stan klienta był lekki

/* ---------- paczka systemu identyfikacji (ZIP): manifest system-social.json v2 + pliki ---------- */
// Kolejność: rozpakowanie i wstępne sprawdzenie → okno z wyborem, co przejąć → wgranie plików do /media
// (podgląd postępu) → podmiana ścieżek na adresy /media → sprawdzSystem → zapis systemu, ustawień i treści.
const PACZKA = { maxZip: 150e6, maxPlikow: 400, maxPlik: 30e6, maxRazem: 300e6 };
const SCIEZKA_RE = /^[a-z0-9][a-z0-9_.\-/]*\.(png|jpe?g|webp|gif|svg|pdf|txt)$/;
const TYP_PLIKU = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', pdf: 'application/pdf', txt: 'text/plain' };
const extOf = p => (p.match(/\.(\w+)$/) || [])[1]?.toLowerCase() || '';
async function czytajPaczke(file) {
  if (file.size > PACZKA.maxZip) throw new Error('Paczka jest za duża (maks. 150 MB).');
  if (!window.JSZip) await loadScript('/static/vendor/jszip.min.js');
  let zip; try { zip = await JSZip.loadAsync(file); } catch { throw new Error('To nie jest poprawny plik ZIP.'); }
  const wpisy = Object.values(zip.files).filter(f => !f.dir);
  if (wpisy.length > PACZKA.maxPlikow) throw new Error(`Paczka ma ${wpisy.length} plików – maksymalnie ${PACZKA.maxPlikow}.`);
  const zla = wpisy.find(f => /(^|[\\/])\.\.([\\/]|$)/.test(f.name) || /^[\\/]|^[a-z]:/i.test(f.name));
  if (zla) throw new Error(`Niedozwolona ścieżka w paczce: ${zla.name}`);
  // manifest w katalogu głównym albo w jednym folderze nadrzędnym (paczka spakowana razem z folderem)
  const man = wpisy.filter(f => /(^|\/)system-social\.json$/.test(f.name)).sort((a, b) => a.name.length - b.name.length)[0];
  if (!man) throw new Error('W paczce nie ma pliku system-social.json.');
  const baza = man.name.slice(0, -'system-social.json'.length);
  let manifest; try { manifest = JSON.parse(await man.async('string')); } catch { throw new Error('system-social.json w paczce nie jest poprawnym JSON.'); }
  if (manifest?.typ !== 'system-social') throw new Error('system-social.json w paczce nie jest plikiem systemu identyfikacji.');
  let razem = 0;
  const plik = async sc => {
    const f = zip.file(baza + sc); if (!f) throw new Error(`Manifest wskazuje plik, którego nie ma w paczce: ${sc}`);
    const blob = await f.async('blob');
    if (blob.size > PACZKA.maxPlik) throw new Error(`Plik ${sc} jest większy niż 30 MB.`);
    if ((razem += blob.size) > PACZKA.maxRazem) throw new Error('Paczka po rozpakowaniu przekracza 300 MB.');
    return new File([blob], sc.split('/').pop(), { type: TYP_PLIKU[extOf(sc)] || 'application/octet-stream' });
  };
  return { manifest, plik, ma: sc => !!zip.file(baza + sc) };
}
// ścieżki plików w manifeście (bez publikacji, które mają pliki względem własnego folderu)
function sciezkiManifestu(m) {
  const out = new Set();
  const walk = o => { for (const [k, v] of Object.entries(o || {})) {
    if (k === 'publikacje') continue;
    if (typeof v === 'string' && SCIEZKA_RE.test(v) && v.includes('/') && !v.includes('..')) out.add(v);
    else if (v && typeof v === 'object') walk(v);
  } };
  walk(m);
  return [...out];
}
const podmien = (o, mapa) => { for (const [k, v] of Object.entries(o || {})) {
  if (typeof v === 'string' && mapa[v]) o[k] = mapa[v];
  else if (v && typeof v === 'object') podmien(v, mapa);
} return o; };
const pubSciezka = (pub, nazwa) => (nazwa.includes('/') ? nazwa : `${String(pub.folder || '').replace(/\/+$/, '')}/${nazwa}`);
const FORMAT_PUB = { karuzela: 'Karuzela', post: 'Post', relacja: 'Relacja', rolka: 'Rolka', wideo: 'Wideo' };
const pubKey = (cid, date, title) => `${cid}|${date}|${pkey(title || '')}`;

async function importPaczki(c, file) {
  if (!window.sprawdzSystem) await loadScript('/marki/wspolny/system.js');
  const pk = await czytajPaczke(file), m = pk.manifest;
  const sciezki = sciezkiManifestu(m);
  for (const sc of sciezki) if (!pk.ma(sc)) throw new Error(`Manifest wskazuje plik, którego nie ma w paczce: ${sc}`);
  // wstępne sprawdzenie układu, zanim cokolwiek wyślemy
  const proba = podmien(structuredClone(m), Object.fromEntries(sciezki.map((sc, i) => [sc, `/media/${String(i).padStart(32, '0')}`])));
  const { blad } = sprawdzSystem(proba);
  if (blad) throw new Error(blad);
  const pubs = (Array.isArray(m.publikacje) ? m.publikacje : []).filter(p => p && /^\d{4}-\d{2}-\d{2}$/.test(p.data || ''));
  for (const p of pubs) for (const g of p.grafiki || []) if (!pk.ma(pubSciezka(p, g))) throw new Error(`Publikacja „${p.tytul}”: brak pliku ${pubSciezka(p, g)}`);
  const istn = new Map(postsOf(c.id).map(p => [pubKey(c.id, p.date, p.title), p]));
  const j = m.jezyk || {}, filary = Array.isArray(m.filary) ? m.filary.filter(f => f?.name) : [];
  const tagi = [...(j.hashtagi?.stale || []), ...(j.hashtagi?.tematyczne || [])].join(' ');
  const opcja = (id, on, label, sub) => `<label class="st-check imp-opt"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}> <span><b>${label}</b>${sub ? `<br><span class="small muted">${sub}</span>` : ''}</span></label>`;
  const ok = await new Promise(res => {
    modal(`<div class="modal-h"><h2 style="font-size:18px">Paczka systemu: ${esc(m.marka?.nazwa || '')}</h2></div>
      <div class="modal-b">
        <div class="small muted" style="margin-bottom:12px">${esc(file.name)} · ${fmtSize(file.size)} · ${sciezki.length} plików systemu${pubs.length ? `, ${pubs.length} publikacji` : ''}. System identyfikacji klienta zostanie zastąpiony nowym.</div>
        ${filary.length ? opcja('impPil', true, `Filary treści (${filary.length})`, c.pillars.length ? `zastąpią obecne (${c.pillars.length}): ${esc(c.pillars.map(p => p.name).join(', '))}` : esc(filary.map(f => f.name).join(', '))) : ''}
        ${j.ton ? opcja('impTon', true, 'Ton komunikacji', c.tone ? 'zastąpi obecny opis tonu' : '') : ''}
        ${tagi ? opcja('impTag', true, 'Hashtagi', esc(tagi)) : ''}
        ${j.bio ? opcja('impBio', true, 'Bio do notatek', 'dopisane na końcu notatek wewnętrznych') : ''}
        ${m.dokument && pk.ma(m.dokument) ? opcja('impDok', true, 'Dokument systemu (PDF)', 'link „System komunikacji (PDF)” w materiałach klienta') : ''}
        ${pubs.length ? opcja('impPub', true, `Publikacje do planu (${pubs.length})`, `${pubs.map(p => `${fmtShort(p.data)} · ${esc(p.tytul || '')}${istn.has(pubKey(c.id, p.data, p.tytul)) ? ' <b>(aktualizacja)</b>' : ''}`).join('<br>')}<br>Trafią do akceptacji klienta; treść z tą samą datą i tematem zostanie zaktualizowana, nie zdublowana.`) : ''}
      </div>
      <div class="modal-f"><button class="btn" data-imp="0">Anuluj</button><button class="btn primary" data-imp="1">Wgraj paczkę</button></div>`);
    const h = e => { const b = e.target.closest('[data-imp], [data-act="close-modal"]'); if (!b) return;
      const wyb = b.dataset.imp === '1' ? Object.fromEntries(['impPil', 'impTon', 'impTag', 'impBio', 'impDok', 'impPub'].map(id => [id, !!$('#' + id)?.checked])) : null;
      document.removeEventListener('click', h, true); res(wyb); };
    document.addEventListener('click', h, true);
  });
  if (!ok) { closeModal(); return; }
  // wgrywanie z paskiem postępu
  const doWgrania = [...sciezki.filter(sc => sc !== m.dokument || ok.impDok)];
  const pubPliki = ok.impPub ? pubs.flatMap(p => [...(p.grafiki || []).map(g => pubSciezka(p, g)), ...(/\.txt$/.test(p.opis || '') ? [pubSciezka(p, p.opis)] : [])]) : [];
  const wszystkie = [...new Set([...doWgrania, ...pubPliki])];
  modal(`<div class="modal-h"><h2 style="font-size:18px">Wgrywam paczkę…</h2></div><div class="modal-b"><div class="imp-bar"><i id="impBar"></i></div><div class="small muted" id="impTxt" style="margin-top:8px"></div></div>`);
  const mapa = {}, info = {}, teksty = {};
  const zdjecia = new Set((Array.isArray(m.zdjecia) ? m.zdjecia : []).map(z => z?.plik || z));
  const raw = async (f, sc) => { const fd = new FormData(); fd.append('file', f, f.name); fd.append('name', sc); return (await api('POST', '/api/media', fd)).url; };
  for (const [i, sc] of wszystkie.entries()) {
    $('#impBar') && ($('#impBar').style.width = `${Math.round(i / wszystkie.length * 100)}%`);
    $('#impTxt') && ($('#impTxt').textContent = `Wgrywam ${i + 1}/${wszystkie.length}: ${sc}`);
    const f = await pk.plik(sc), ext = extOf(sc);
    try {
      if (ext === 'txt') { teksty[sc] = (await f.text()).slice(0, 20000); continue; }
      if (ext === 'svg') { const md = await blobToMedia(f, f.name.replace(/\.svg$/, '.png'), 1500); mapa[sc] = md.src; continue; }  // SVG zapisujemy jako PNG
      if (ext === 'pdf') { mapa[sc] = await raw(f, sc); continue; }
      if (zdjecia.has(sc) || pubPliki.includes(sc)) { const md = await postImageToMedia(f, sc.split('/').pop()); mapa[sc] = md.orig; info[sc] = md; continue; }
      mapa[sc] = await raw(f, sc);  // logo, tła, wzorce: oryginał bez zmian
    } catch (e) { closeModal(); throw new Error(`${sc}: ${e.message}`); }
  }
  // manifest z adresami /media; zdjęcia dostają podgląd i wymiary (potrzebne do automatycznego kadru)
  const gotowy = structuredClone(m);
  delete gotowy.publikacje;
  if (Array.isArray(gotowy.zdjecia)) gotowy.zdjecia = gotowy.zdjecia.map(z => { const sc = z?.plik || z, md = info[sc]; return md ? { ...(typeof z === 'object' ? z : {}), plik: md.orig, podglad: md.src, w: md.w, h: md.h } : z; });
  if (!ok.impDok) delete gotowy.dokument;
  podmien(gotowy, mapa);
  const { system, blad: b2 } = sprawdzSystem(gotowy);
  if (b2) { closeModal(); throw new Error(b2); }
  c.system = { ...system, plik: file.name.slice(0, 80), wczytano: Date.now(),
    paczka: Object.fromEntries(Object.entries(mapa).filter(([sc]) => !pubPliki.includes(sc) || doWgrania.includes(sc))) };
  c.brand = 'plik';
  // ustawienia klienta
  if (ok.impPil) c.pillars = filary.slice(0, 20).map(f => { const old = c.pillars.find(p => pkey(p.name) === pkey(f.name));
    return { id: old?.id || uid(), goal: '', audience: '', desc: '', what: '', examples: '', avoid: '', tips: '', ...old,
      ...Object.fromEntries(Object.entries(f).filter(([k, v]) => ['name', 'goal', 'audience', 'desc', 'what', 'examples', 'avoid', 'tips'].includes(k) && typeof v === 'string').map(([k, v]) => [k, v.slice(0, 2000)])),
      color: /^#[0-9a-f]{6}$/i.test(f.color || '') ? f.color : old?.color || PILLAR_COLORS[0] }; });
  if (ok.impTon) c.tone = String(j.ton).slice(0, 4000);
  if (ok.impTag) c.hashtags = tagi.slice(0, 2000);
  if (ok.impBio && !String(c.notes || '').includes(String(j.bio).trim())) c.notes = `${c.notes ? c.notes.trim() + '\n\n' : ''}Bio:\n${String(j.bio).trim()}`.slice(0, 8000);
  if (ok.impDok && system.dokument) {
    const url = new URL(system.dokument, location.origin).href, ls = (c.links = linksOf(c).filter(l => l.name !== 'System komunikacji (PDF)'));
    ls.unshift({ name: 'System komunikacji (PDF)', url });
  }
  // treści z paczki: nowa albo aktualizacja tej z tą samą datą i tematem
  let nowe = 0, akt = 0;
  if (ok.impPub) for (const p of pubs) {
    let opis = /\.txt$/.test(p.opis || '') ? teksty[pubSciezka(p, p.opis)] || '' : String(p.opis || '');
    let hashtags = String(p.hashtagi || '');
    if (!hashtags) { const ak = opis.trim().split(/\n\s*\n/); if (ak.length > 1 && /^#/.test(ak.at(-1).trim())) { hashtags = ak.pop().trim(); opis = ak.join('\n\n'); } }
    const kan = p.kanaly || { meta: true, li: false };
    const pola = { title: String(p.tytul || '').slice(0, 300), format: FORMAT_PUB[pkey(p.format || '')] || p.format || 'Post', meta: kan.meta !== false, li: !!kan.li,
      time: /^\d{1,2}:\d{2}$/.test(p.godzina || '') ? p.godzina : '', pillar: p.filar || '', onGraphic: p.naGrafice || '', cta: p.cta || '', hashtags, brief: p.brief || '',
      [kan.meta === false && kan.li ? 'copyLi' : 'copyMeta']: opis.trim(), media: (p.grafiki || []).map(g => info[pubSciezka(p, g)]).filter(Boolean) };
    const stara = istn.get(pubKey(c.id, p.data, p.tytul));
    if (stara) { Object.assign(stara, pola); akt++; }
    else { state.posts.push(newPost({ clientId: c.id, date: p.data, month: p.data.slice(0, 7), week: '', approval: 'pending', ...pola })); nowe++; }
  }
  closeModal(); save(true); render();
  toast(`Wczytano paczkę „${system.marka.nazwa}”${ok.impPub ? ` · treści: ${nowe} nowych, ${akt} zaktualizowanych` : ''}`, 6000);
}
// „Pobierz obecny”: system z paczki wraca jako ZIP z tymi samymi ścieżkami plików, system z samego JSON – jako JSON
async function pobierzSystem(c) {
  const { plik, wczytano, paczka, ...s } = c.system;
  const pobierz = (blob, nazwa) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nazwa; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  if (!paczka || !Object.keys(paczka).length) return pobierz(new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }), plik?.endsWith('.json') ? plik : 'system-social.json');
  toast('Składam paczkę…');
  if (!window.JSZip) await loadScript('/static/vendor/jszip.min.js');
  const zip = new JSZip(), wstecz = Object.fromEntries(Object.entries(paczka).map(([sc, u]) => [u, sc]));
  const man = podmien(structuredClone(s), wstecz);
  if (Array.isArray(man.zdjecia)) man.zdjecia = man.zdjecia.map(({ podglad, w, h, ...z }) => z);
  const { logoV2, ...reszta } = man;
  zip.file('system-social.json', JSON.stringify({ ...reszta, logo: { ...(logoV2 || {}), ...man.logo } }, null, 2));
  for (const [sc, u] of Object.entries(paczka)) zip.file(sc, await (await fetch(u)).blob());
  pobierz(await zip.generateAsync({ type: 'blob' }), plik?.endsWith('.zip') ? plik : 'system-social.zip');
}
async function uploadSystem(c0) {
  const [f] = await pickFiles('.zip,.json,application/zip,application/json', false); if (!f) return;
  // po zamknięciu okna wyboru pliku odświeżenie z serwera mogło podmienić obiekty klientów – bierzemy aktualny
  const c = clientById(c0.id) || c0;
  if (/\.zip$/i.test(f.name) || /zip/.test(f.type)) {
    busyImport = true;
    try { await importPaczki(c, f); } catch (e) { closeModal(); toast(e.message, 8000); } finally { busyImport = false; }
    return;
  }
  try {
    if (f.size > 3e6) throw new Error('Plik jest za duży (maks. 3 MB).');
    let raw; try { raw = JSON.parse(await f.text()); } catch { throw new Error('To nie jest poprawny plik JSON.'); }
    if (!window.sprawdzSystem) await loadScript('/marki/wspolny/system.js');
    const { system, blad } = sprawdzSystem(raw);
    if (blad) throw new Error(blad);
    for (const k of ['naCiemnym', 'naJasnym', 'znak']) {
      const v = system.logo[k];
      if (/^data:image\/(png|jpeg|webp)/.test(v) && v.length > 60000) system.logo[k] = (await blobToMedia(await (await fetch(v)).blob(), `logo-${k}.png`, 1200)).src;
      else if (v.startsWith('data:') && v.length > 400000) throw new Error(`Logo „${k}” jest za duże – zmniejsz je albo podaj adres pliku.`);
    }
    c.system = { ...system, plik: f.name.slice(0, 80), wczytano: Date.now() };
    c.brand = 'plik';
    save(); render(); toast(`Wczytano system identyfikacji „${system.marka.nazwa}”`, 4000);
  } catch (e) { toast(e.message, 7000); }
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act="sys-upload"], [data-act="sys-download"]'); if (!el || PORTAL_TOKEN) return;
  const c = clientById(route().id); if (!c) return;
  if (el.dataset.act === 'sys-upload') return uploadSystem(c);
  return pobierzSystem(c).catch(err => toast(err.message, 6000));
});

/* ================= client views ================= */
// dokument PDF z kompletną identyfikacją (z paczki systemu) – podgląd tylko w koncie klienta
const identityPdf = c => /^\/media\/[A-Za-z0-9_-]{4,40}$/.test(c.system?.dokument || '') ? c.system.dokument : '';
function viewIdentity(c) {
  const u = identityPdf(c), n = `System identyfikacji ${c.system?.marka?.nazwa || c.name}`;
  return `<div class="card pdf-card"><div class="card-h"><h3>${esc(n)}</h3><span class="small muted">· kompletna identyfikacja wizualna marki</span><span class="grow"></span>
      <a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener">Otwórz w nowej karcie</a>
      <a class="btn sm" href="${esc(u)}?dl=1&n=${encodeURIComponent(n)}">⤓ Pobierz PDF</a></div>
    <iframe class="pdf-view" src="${esc(u)}#view=FitH" title="${esc(n)}"></iframe></div>`;
}
function viewClient(c, tab) {
  const brand = clientBrand(c), pdf = isClient() && identityPdf(c);
  const tabs = [['plan', 'Plan (tabela)'], ['kalendarz', 'Kalendarz'], ...(brand ? [['grafiki', 'Grafiki']] : []), ...(pdf ? [['identyfikacja', 'Identyfikacja (PDF)']] : []), ['profil', 'Profil, filary i ustawienia']];
  if ((tab === 'grafiki' && !brand) || (tab === 'identyfikacja' && !pdf)) tab = 'plan';
  let content;
  if (tab === 'identyfikacja') content = viewIdentity(c);
  else if (tab === 'kalendarz') content = viewCalendar(c);
  else if (tab === 'grafiki') content = viewStudio({ did: '' }, c);
  else if (tab === 'profil') content = viewProfile(c);
  else content = viewTable(c);
  return `<div class="container ${(tab === 'plan' && ui.full) || tab === 'grafiki' || tab === 'identyfikacja' ? 'wide' : ''}">
    <div class="topbar">${avatar(c, 44)}<div><h1>${esc(c.name)}</h1>
      <div class="muted small row" style="gap:12px"><span class="ch">${ICON.ig}${ICON.fb} ${esc(c.igHandle ? '@' + c.igHandle : '—')}</span><span class="ch">${ICON.li} ${esc(c.liName || '—')}</span></div></div>
      <div class="grow"></div>
      ${isClient() ? '' : `<button class="btn" data-act="share" data-id="${c.id}">🔗 Link dla klienta</button>`}
      ${aiUi(`data-ai="plan-open" data-client="${c.id}"`, 'Zaplanuj z AI')}
      ${brand ? `<button class="btn" data-sa="new-top" data-client="${c.id}">＋ Nowa grafika</button>` : ''}
      <button class="btn primary" data-act="new-post" data-client="${c.id}">＋ Nowa treść</button></div>
    ${isClient() ? '' : linksBar(c)}
    <div class="tabs">${tabs.map(([k, l]) => `<a href="#/k/${c.id}/${k}" class="${tab === k ? 'active' : ''}">${l}</a>`).join('')}</div>
    ${content}
  </div>`;
}

const matchStatus = p => ui.st === 'all' || (ui.st === 'unpub' ? !p.published : ui.st === 'pub' ? p.published : p.approval === ui.st);
const matchCh = p => ui.ch === 'all' || p[ui.ch];
function filterPosts(c) {
  const q = ui.q.trim().toLowerCase();
  return postsOf(c.id).filter(p =>
    (ui.month === 'all' || postMonth(p) === ui.month) && matchCh(p) && matchStatus(p) &&
    (!q || [p.title, p.brief, p.copyMeta, p.copyLi, p.hashtags, p.pillar, p.cta, p.onGraphic].join(' ').toLowerCase().includes(q)));
}

function toolbar(withAll) {
  return `<div class="toolbar">
    <div class="monthnav">
      <button class="btn icon" data-act="month" data-d="-1" ${ui.month === 'all' ? 'disabled' : ''}>‹</button>
      <div class="label">${ui.month === 'all' ? 'Wszystkie miesiące' : monthLabel(ui.month)}</div>
      <button class="btn icon" data-act="month" data-d="1" ${ui.month === 'all' ? 'disabled' : ''}>›</button>
      <button class="btn sm ghost" data-act="month" data-d="0">Dziś</button>
      ${withAll ? `<button class="btn sm ${ui.month === 'all' ? '' : 'ghost'}" data-act="month-all">Wszystkie</button>` : ''}
    </div>
    <div class="grow"></div>
    <div class="seg">
      <button class="${ui.ch === 'all' ? 'on' : ''}" data-act="ch" data-v="all">Wszystkie</button>
      <button class="${ui.ch === 'meta' ? 'on' : ''}" data-act="ch" data-v="meta"><span class="ch">${ICON.ig}${ICON.fb}</span>FB + IG</button>
      <button class="${ui.ch === 'li' ? 'on' : ''}" data-act="ch" data-v="li"><span class="ch">${ICON.li}</span>LinkedIn</button>
    </div>
    <select class="select" style="width:auto" data-bind="st">
      <option value="all">Każdy status</option>
      ${Object.entries(APPROVAL).map(([k, v]) => `<option value="${k}" ${ui.st === k ? 'selected' : ''}>${v.label}</option>`).join('')}
      <option value="unpub" ${ui.st === 'unpub' ? 'selected' : ''}>Nieopublikowane</option>
      <option value="pub" ${ui.st === 'pub' ? 'selected' : ''}>Opublikowane</option>
    </select>
    ${withAll ? `<input class="input" style="width:180px" placeholder="Szukaj…" data-bind="q" value="${esc(ui.q)}">
      <div class="seg"><button class="${!ui.full ? 'on' : ''}" data-act="full" data-v="0" title="Zwięzła tabela">Zwięzły</button><button class="${ui.full ? 'on' : ''}" data-act="full" data-v="1" title="Wszystkie kolumny jak w Excelu">Jak w Excelu</button></div>` : ''}
  </div>`;
}

function pillarsBar(c, posts) {
  if (!c.pillars?.length) return '';
  const cnt = {}; posts.forEach(p => { const k = pillarOf(c, p.pillar)?.name || '—'; cnt[k] = (cnt[k] || 0) + 1; });
  return `<div class="pillars-bar"><span class="small muted">Filary:</span>${c.pillars.map(p => `<span class="pill" style="--pc:${esc(p.color)}" title="${esc(p.goal || '')}">${esc(p.name)} <b>${cnt[p.name] || 0}</b></span>`).join('')}
    ${cnt['—'] ? `<span class="pill" style="--pc:#94a3b8">bez filaru <b>${cnt['—']}</b></span>` : ''}</div>`;
}

function mediaCell(p) {
  const m = p.media[0];
  if (!m) return `<span class="thumb">—</span>`;
  const n = p.media.filter(mediaFileId).length, dl = n > 1 ? dlAllHref(p) : n ? dlHref(p, p.media.findIndex(mediaFileId)) : '';
  return `<div class="mcell">${mediaThumbCell(p, m)}${dl ? `<a class="mdl" data-act="dl" href="${dl}" download title="${n > 1 ? `Pobierz wszystkie (${n}) – ZIP` : 'Pobierz grafikę'}">⤓${n > 1 ? ' ' + n : ''}</a>` : ''}</div>`;
}
function mediaThumbCell(p, m) {
  const t = mediaThumb(m);
  return t ? `<span class="thumb" style="padding:0"><img src="${esc(t)}" style="width:100%;height:100%;object-fit:cover;border-radius:7px" onerror="this.replaceWith(document.createTextNode('🔗'))">${p.media.length > 1 ? `<span class="n">${p.media.length}</span>` : ''}</span>` : `<span class="thumb">🔗</span>`;
}
function pubCell(p) {
  if (!p.date && !p.week && !p.published) return `<span class="small faint">—</span>`;
  const late = p.date ? p.date < TODAY : p.week ? ymd(addDays(parseYmd(p.week), 6)) < TODAY : false;
  if (!p.published) return `<button class="pubbtn" data-act="toggle-pub" data-id="${p.id}" title="Kliknij, aby oznaczyć jako opublikowane">${late ? '⚠ Oczekuje' : 'Oczekuje'}</button>`;
  const sh = pubShift(p);
  return `<div class="pubcell"><button class="pubbtn done" data-act="toggle-pub" data-id="${p.id}" title="Kliknij, aby cofnąć do „Oczekuje”">✓ Opublikowano</button>
    <input type="date" class="pubd" data-act="pub-date" data-pubd="${p.id}" value="${esc(p.publishedAt)}" title="Faktyczna data publikacji – zmień, jeśli różni się od planu">
    ${sh ? `<div class="pub-sh" title="Plan: ${esc(planLabel(p))}">↪ ${esc(sh)}</div>` : ''}</div>`;
}
function dateCell(p) {
  if (!p.date) return `<td class="date">${p.week ? `<span style="font-weight:600">Tydz. ${weekNo(p.week, postMonth(p)) || ''}</span><small>${weekRange(p.week)}</small>` : '<span class="faint" style="font-weight:500">rezerwa</span>'}</td>`;
  const d = parseYmd(p.date);
  return `<td class="date">${fmtShort(p.date)}${p.time ? ` <span class="muted" style="font-weight:400">${esc(p.time)}</span>` : ''}<small>${DOW[(d.getDay() + 6) % 7]}</small></td>`;
}
function rowHtml(c, p) {
  const ncm = p.comments.filter(x => x.role !== 'sys').length;
  const status = `${badge(p.approval)}${ncm ? `<div class="small muted" style="margin-top:4px">💬 ${ncm}</div>` : ''}${p.toConfirm ? `<div class="small" style="margin-top:4px;color:#92400e">❓ do potwierdzenia</div>` : ''}`;
  const ttl = `<div class="ttl">${p.unread ? '<span class="newdot" title="Nowa uwaga klienta"></span> ' : ''}${esc(p.title || 'Bez tematu')}</div>`;
  const tx = (s, w) => `<td><div class="tx ${w ? 'w3' : ''}">${esc(s) || '<span class="faint">—</span>'}</div></td>`;
  if (ui.full) return `<tr class="r ${p.approval === 'draft' ? 'draft' : ''}" data-act="open-post" data-id="${p.id}">
    ${dateCell(p)}<td><span class="ch">${chIcons(p)}</span><div class="small muted" style="margin-top:3px">${esc(p.format)}</div></td><td>${pillarChip(c, p.pillar)}</td>
    <td style="min-width:200px">${ttl}</td>${tx(p.brief)}${tx(p.copyMeta, 1)}${tx(p.copyLi, 1)}${tx(p.onGraphic)}${tx(p.cta)}${tx(p.hashtags)}${tx(p.mentions)}${tx(p.materialBrief)}
    <td>${mediaCell(p)}</td>${tx(p.toConfirm)}<td>${status}</td><td>${pubCell(p)}</td></tr>`;
  return `<tr class="r ${p.approval === 'draft' ? 'draft' : ''}" data-act="open-post" data-id="${p.id}">
    ${dateCell(p)}
    <td><span class="ch">${chIcons(p)}</span><div class="small muted" style="margin-top:3px">${esc(p.format)}</div></td>
    <td>${mediaCell(p)}</td>
    <td style="min-width:260px">${ttl}<div class="copy">${esc(p.copyMeta || p.copyLi || p.brief) || '<span class="faint">Brak treści</span>'}</div></td>
    <td style="max-width:170px">${pillarChip(c, p.pillar)}</td>
    <td>${status}</td><td>${pubCell(p)}</td></tr>`;
}
const HEAD_COMPACT = ['Data', 'Kanał / format', 'Materiał', 'Temat i opis', 'Filar', 'Akceptacja', 'Publikacja'];
const HEAD_FULL = ['Data', 'Kanał / format', 'Filar', 'Temat', 'Założenie', 'Opis FB + IG', 'Opis LinkedIn', 'Tekst na grafice', 'CTA', 'Hashtagi', 'Oznaczenia', 'Materiał – opis', 'Materiał', 'Do potwierdzenia', 'Akceptacja', 'Publikacja'];

function monthBlock(c, mk, posts, showHeader) {
  const cols = (ui.full ? HEAD_FULL : HEAD_COMPACT).length;
  const md = monthData(c.id, mk);
  let h = showHeader ? `<tr class="mh"><td colspan="${cols}">${monthLabel(mk)}</td></tr>` : '';
  const weeks = weeksOfMonth(mk);
  const filtersOn = ui.ch !== 'all' || ui.st !== 'all' || ui.q;
  weeks.forEach((w, i) => {
    const wp = sortPosts(posts.filter(p => postWeek(p) === w));
    if (filtersOn && !wp.length) return;
    h += `<tr class="wk"><td colspan="${cols}"><div class="row">
      <b style="white-space:nowrap">Tydzień ${i + 1}</b><span class="small muted" style="white-space:nowrap">${weekRange(w)}</span>
      <input class="wk-in" data-week="${w}" data-mk="${mk}" value="${esc(md.weeks[w] || '')}" placeholder="Temat tygodnia…">
      <span class="grow"></span><span class="small muted" style="white-space:nowrap">${wp.length} ${wp.length === 1 ? 'treść' : 'treści'}</span>
      <button class="btn sm ghost" data-act="new-post" data-client="${c.id}" data-week="${w}" data-mk="${mk}" title="Dodaj treść w tym tygodniu">＋</button></div></td></tr>`;
    h += wp.map(p => rowHtml(c, p)).join('');
  });
  const res = sortPosts(posts.filter(p => !postWeek(p)));
  if (res.length || !filtersOn) {
    h += `<tr class="wk res"><td colspan="${cols}"><div class="row"><b>Rezerwa</b><span class="small muted">posty zapasowe i pomysły bez terminu</span><span class="grow"></span>
      <span class="small muted">${res.length}</span><button class="btn sm ghost" data-act="new-post" data-client="${c.id}" data-reserve="1" data-mk="${mk}" title="Dodaj do rezerwy">＋</button></div></td></tr>`;
    h += res.map(p => rowHtml(c, p)).join('');
  }
  return h;
}

function viewTable(c) {
  const ps = filterPosts(c);
  const months = ui.month === 'all' ? [...new Set(postsOf(c.id).map(postMonth))].sort() : [ui.month];
  const head = ui.full ? HEAD_FULL : HEAD_COMPACT;
  const body = months.map(mk => monthBlock(c, mk, ps.filter(p => postMonth(p) === mk), ui.month === 'all')).join('');
  const md = monthData(c.id, ui.month);
  return `${toolbar(true)}${pillarsBar(c, ps)}
    <div class="card tbl-wrap" style="${ui.full ? 'max-height:calc(100vh - 260px)' : ''}">
      <table class="plan ${ui.full ? 'full' : ''}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${body || `<tr><td colspan="${head.length}"><div class="empty"><b>Brak treści</b>Dodaj treść albo zaimportuj plan z Excela.</div></td></tr>`}</tbody></table>
    </div>
    <div class="row wrap" style="margin-top:12px"><span class="small muted">${ps.length} pozycji · kliknij wiersz, aby edytować · kliknij status publikacji, aby go przełączyć</span><span class="grow"></span>
      ${isClient() ? '' : `<button class="btn sm" data-act="import-xlsx" data-client="${c.id}">⤒ Import z Excela</button>`}
      <button class="btn sm" data-act="xlsx" data-id="${c.id}">⤓ Eksport do Excela</button>
      <button class="btn sm ghost" data-act="xlsx-blank" data-id="${c.id}" title="Pusty plan w tym samym układzie (FB + IG, LinkedIn, Opis filarów) – do wypełnienia i zaimportowania">⤓ Pusty szablon</button></div>
    ${ui.month !== 'all' ? `<div class="card notes-card" style="margin-top:16px"><div class="card-h"><h3>Uwagi operacyjne i do potwierdzenia</h3><span class="small muted">· ${monthLabel(ui.month).toLowerCase()} · widoczne dla klienta</span></div>
      <div class="card-b"><textarea class="input" data-notes="${ui.month}" placeholder="Zasady publikacji, rzeczy do potwierdzenia z klientem przed publikacją…">${esc(md.notes)}</textarea></div></div>` : ''}`;
}

function chip(p, editable, tbd) {
  const c = clientById(p.clientId);
  const pc = pillarOf(c, p.pillar)?.color;
  const sh = pubShift(p), moved = !!sh;
  const tip = `${esc(p.title)}${p.pillar ? ' · ' + esc(p.pillar) : ''}${tbd ? ' · dzień do ustalenia' : ''}${p.published && p.publishedAt ? ` · plan: ${esc(planLabel(p))} · opublikowano ${fmtShort(p.publishedAt)}${sh ? ' (' + esc(sh) + ')' : ''}` : ''}`;
  return `<div class="chip ${p.approval} ${p.published ? 'pub' : ''} ${tbd ? 'tbd' : ''}" ${editable ? 'draggable="true"' : ''} data-act="${editable ? 'open-post' : 'portal-jump'}" data-id="${p.id}" title="${tip}">
    ${p.meta ? ICON.ig : ''}${p.li ? ICON.li : ''}${pc ? `<span class="pd" style="background:${esc(pc)}"></span>` : ''}${p.time ? `<span class="tm">${esc(p.time)}</span>` : ''}<span class="t">${esc(p.title || p.format)}</span>${moved ? `<span class="pmv">↪ ${fmtShort(p.publishedAt)}</span>` : ''}${p.unread && editable ? '<span class="newdot"></span>' : ''}</div>`;
}
const WEEK_SLOTS = { 1: [0], 2: [1, 2], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4] };
function calendarGrid(c, posts, mk, editable) {
  const [y, m] = mk.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const start = addDays(first, -((first.getDay() + 6) % 7));
  const last = new Date(y, m, 0);
  const days = Math.ceil(((first.getDay() + 6) % 7 + last.getDate()) / 7) * 7;
  const by = {}; posts.filter(p => p.date).forEach(p => (by[p.date] ||= []).push(p));
  // treści z tygodniem bez dnia: rozkładamy na dni tygodnia (pon / wt śr / pon śr pt …), dzień jest tylko orientacyjny
  const tbd = new Set(), weekly = {};
  posts.filter(p => !p.date && p.week).forEach(p => {
    const pd = p.published && p.publishedAt, wEnd = ymd(addDays(parseYmd(p.week), 6));
    if (pd && p.publishedAt >= p.week && p.publishedAt <= wEnd) (by[p.publishedAt] ||= []).push(p);
    else (weekly[p.week] ||= []).push(p);
  });
  Object.entries(weekly).forEach(([w, list]) => {
    const n = list.length, slots = WEEK_SLOTS[n] || list.map((_, i) => Math.floor(i * 5 / n));
    sortPosts(list).forEach((p, i) => { const k = ymd(addDays(parseYmd(w), slots[i])); (by[k] ||= []).push(p); tbd.add(p); });
  });
  const md = monthData(c.id, mk);
  let h = DOW.map(d => `<div class="dh">${d}</div>`).join('');
  for (let i = 0; i < days; i++) {
    const d = addDays(start, i), k = ymd(d);
    if (i % 7 === 0) {
      // pasek każdego tygodnia (także bez tematu i treści); w panelu agencji temat można wpisać od razu tutaj
      const theme = md.weeks[k], n = (weekly[k] || []).length;
      h += `<div class="wkbar"><b>Tydzień ${i / 7 + 1}</b><span class="muted">${weekRange(k)}</span>${editable
        ? `<input class="wk-in" data-week="${k}" data-mk="${mk}" value="${esc(theme || '')}" placeholder="Temat tygodnia…">`
        : theme ? `<span>· ${esc(theme)}</span>` : ''}${n ? `<span class="muted wk-n">${n} ${n === 1 ? 'treść' : 'treści'} z dniem do ustalenia</span>` : ''}</div>`;
    }
    const chips = sortPosts(by[k] || []).map(p => chip(p, editable, tbd.has(p))).join('');
    h += `<div class="d ${k.slice(0, 7) !== mk ? 'out' : ''} ${k === TODAY ? 'today' : ''}" data-date="${k}">
      <div class="num">${d.getDate()}</div>${editable ? `<button class="add" data-act="new-post" data-date="${k}" data-client="${c.id}" title="Dodaj treść">+</button>` : ''}${chips}</div>`;
  }
  const undated = sortPosts(posts.filter(p => !p.date && !p.week));
  return `<div class="cal">${h}</div>
    ${undated.length ? `<div class="card" style="margin-top:12px"><div class="card-b" style="padding:12px 14px"><div class="small" style="font-weight:600">Rezerwa – ${undated.length}${editable ? ' <span class="muted" style="font-weight:400">· przeciągnij na dzień, aby zaplanować</span>' : ''}</div>
      <div class="undated">${undated.map(p => chip(p, editable)).join('')}</div></div></div>` : ''}
    <div class="legend"><span><i style="background:#d1d5db"></i>Szkic</span><span><i style="background:#f59e0b"></i>Do akceptacji</span><span><i style="background:#10b981"></i>Zaakceptowany</span><span><i style="background:#ef4444"></i>Do poprawy</span><span style="text-decoration:line-through">Opublikowany</span><span><i style="background:#fff;border:1px dashed #6b7280"></i>Dzień do ustalenia</span>
    ${editable ? '<span class="grow"></span><span>Przeciągnij treść na inny dzień, aby zmienić datę</span>' : ''}</div>`;
}

function viewCalendar(c) {
  if (ui.month === 'all') ui.month = TODAY.slice(0, 7);
  const ps = postsOf(c.id).filter(p => postMonth(p) === ui.month && matchCh(p) && matchStatus(p));
  return toolbar(false) + pillarsBar(c, ps) + calendarGrid(c, ps, ui.month, true);
}

function viewProfile(c) {
  const f = (k, label, ph = '', type = 'input') => `<div class="field"><label>${label}</label>${type === 'textarea'
    ? `<textarea class="input" data-cfield="${k}" placeholder="${esc(ph)}" rows="3">${esc(c[k])}</textarea>`
    : `<input class="input" data-cfield="${k}" placeholder="${esc(ph)}" value="${esc(c[k])}">`}</div>`;
  const pf = (i, k, label, ph = '', ta) => `<div class="field" style="margin-bottom:8px"><label>${label}</label>${ta
    ? `<textarea class="input" data-pfield="${i}.${k}" rows="2" style="min-height:52px" placeholder="${esc(ph)}">${esc(c.pillars[i][k])}</textarea>`
    : `<input class="input" data-pfield="${i}.${k}" placeholder="${esc(ph)}" value="${esc(c.pillars[i][k])}">`}</div>`;
  const pillars = (c.pillars || []).map((p, i) => `<div class="pl-card" style="--pc:${esc(p.color)}">
    <div class="row" style="margin-bottom:8px"><input type="color" data-pfield="${i}.color" value="${esc(p.color)}" style="width:30px;height:26px;border:0;padding:0;background:none">
      <input class="input" data-pfield="${i}.name" value="${esc(p.name)}" style="font-weight:600"><span class="small muted" style="white-space:nowrap">${postsOf(c.id).filter(x => pillarOf(c, x.pillar) === p).length} treści</span>
      <button class="btn sm ghost" data-act="pl-del" data-i="${i}" title="Usuń filar">✕</button></div>
    <div class="two">${pf(i, 'goal', 'Cel filaru')}${pf(i, 'audience', 'Grupa docelowa')}</div>
    ${pf(i, 'desc', 'Opis', '', 1)}
    <div class="two">${pf(i, 'what', 'Co publikujemy', '', 1)}${pf(i, 'examples', 'Przykłady tematów', '', 1)}</div>
    <div class="two">${pf(i, 'avoid', 'Czego unikać i najczęstsze błędy', '', 1)}${pf(i, 'tips', 'Rekomendacje', '', 1)}</div></div>`).join('');
  return `<div class="settings">
    <div class="card"><div class="card-h"><h3>Klient</h3></div><div class="card-b">
      <div class="row avatar-drop" data-avatar-drop style="gap:14px;margin-bottom:14px" title="Przeciągnij tu plik z logo">${avatar(c, 64)}
        <div class="row wrap"><button class="btn sm" data-act="client-avatar">Wgraj logo / avatar</button>${c.avatar ? '<button class="btn sm ghost" data-act="client-avatar-rm">Usuń</button>' : ''}
        <span class="small muted" style="width:100%">PNG, JPG, WEBP lub SVG – możesz też przeciągnąć plik tutaj</span>
        <label class="row small muted" style="gap:6px">Kolor <input type="color" data-cfield="color" value="${esc(c.color)}" style="width:34px;height:26px;border:0;padding:0;background:none"></label></div></div>
      ${f('name', 'Nazwa klienta')}
      ${f('contact', 'Osoba kontaktowa / akceptująca', 'np. Anna Nowak – marketing')}
      ${isClient() ? '' : brandField(c)}
      ${isClient() ? '' : f('notes', 'Notatki wewnętrzne', 'Wytyczne, zakazy, ustalenia…', 'textarea')}
    </div></div>
    <div class="card"><div class="card-h"><h3>Profile w social media</h3></div><div class="card-b">
      <div class="prof-head"><span class="ch">${ICON.ig}${ICON.fb}</span><b>Instagram + Facebook</b><span class="small muted">· wspólny opis</span></div>
      <div class="two">${f('igHandle', 'Nazwa konta Instagram', 'bez @')}${f('fbName', 'Nazwa strony Facebook')}</div>
      <div class="prof-head" style="margin-top:6px"><span class="ch">${ICON.li}</span><b>LinkedIn</b><span class="small muted">· osobny opis</span></div>
      <div class="two">${f('liName', 'Nazwa strony / profilu')}${f('liFollowers', 'Obserwujący (do podglądu)', 'np. 4 812')}</div>
      ${f('freq', 'Zasady i częstotliwość publikacji', 'np. dni robocze, 4 posty tygodniowo FB + IG', 'textarea')}
    </div></div>
    ${isClient() ? '' : linksCard(c)}
    <div class="card" style="grid-column:1/-1"><div class="card-h"><h3>Strategia</h3><span class="grow"></span>${aiUi('data-ai="strategy-pdf"', 'Wczytaj strategię z PDF', 'btn sm')}</div><div class="card-b">
      <div class="two">${f('tone', 'Ton komunikacji', 'np. bez długich myślników i list, emoji z umiarem', 'textarea')}<div>${f('audience', 'Grupa docelowa')}${f('hashtags', 'Stałe hashtagi', '#marka #branża')}</div></div>
      ${f('strategy', 'Jak filary współgrają', 'np. Filar 1 przyciąga uwagę, Filar 2 pokazuje ofertę, Filar 3 domyka decyzję zaufaniem', 'textarea')}
      ${isClient() ? '' : `<div class="field"><label>Pełna strategia dla AI <span class="hint">· klient tego nie widzi</span></label>
        <textarea class="input" data-cfield="strategyDoc" rows="8" placeholder="Cele, pozycjonowanie, oferta, kluczowe komunikaty, zakazy… Wklej strategię albo wczytaj ją z PDF – asystent AI opiera na niej plan i treści.">${esc(c.strategyDoc)}</textarea></div>`}
    </div></div>
    <div class="card" style="grid-column:1/-1"><div class="card-h"><h3>Filary komunikacji</h3><span class="small muted">· podpowiadane w edytorze, kolor widać w planie i kalendarzu</span><span class="grow"></span><button class="btn sm" data-act="pl-add">＋ Dodaj filar</button></div>
      <div class="card-b">${pillars || '<div class="small muted">Brak filarów. Dodaj je ręcznie albo zaimportuj z arkusza „Opis filarów”.</div>'}
      <div class="row" style="margin-top:10px"><span class="small muted">Zmiany zapisują się automatycznie.</span><span class="grow"></span>${me?.role === 'admin' ? `<button class="btn sm bad" data-act="del-client" data-id="${c.id}">Usuń klienta</button>` : ''}</div></div></div>
  </div>`;
}

/* ================= media helpers ================= */
function driveId(url) { const m = String(url).match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/); return m ? m[1] : null; }
function mediaThumb(m) {
  if (m.type === 'image') return m.src;
  if (m.thumb) return m.thumb;
  const id = driveId(m.url); if (id) return `https://drive.google.com/thumbnail?id=${id}&sz=w1200`;
  if (/\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(m.url)) return m.url;
  return null;
}
const linkName = url => { if (/drive\.google\.com\/drive\/.*folders/.test(url)) return 'Folder na Dysku Google'; if (driveId(url)) return 'Plik z Dysku Google'; try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'link'; } };
// czy obraz ma choć jeden (pół)przezroczysty piksel – wtedy zapisujemy PNG, bo JPG zamieniłby tło na czarne
function hasTransparency(ctx, w, h) {
  const d = ctx.getImageData(0, 0, w, h).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return true;
  return false;
}
// max – dłuższy bok po zmniejszeniu; SVG (bez własnej rozdzielczości) rysujemy dokładnie w tym rozmiarze
function blobToMedia(blob, name, max = 1600) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const svg = blob.type === 'image/svg+xml';
      const w0 = img.naturalWidth || img.width || max, h0 = img.naturalHeight || img.height || max;
      const s = svg ? max / Math.max(w0, h0) : Math.min(1, max / Math.max(w0, h0));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * s)); c.height = Math.max(1, Math.round(h0 * s));
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const png = !/jpe?g/.test(blob.type) && hasTransparency(ctx, c.width, c.height);
      // zmniejszona kopia trafia na serwer; w treści zapisujemy tylko jej adres
      c.toBlob(async out => {
        if (!out) { rej(new Error(`${name || 'Plik'}: nie udało się przygotować obrazu`)); return; }
        try {
          const fd = new FormData();
          fd.append('file', out, name || 'obraz');
          fd.append('name', name || 'obraz');
          const up = await api('POST', '/api/media', fd);
          res({ id: up.id, type: 'image', src: up.url, name: name || 'obraz', w: c.width, h: c.height });
        } catch (e) { rej(new Error(`${name || 'Plik'}: ${e.message}`)); }
      }, png ? 'image/png' : 'image/jpeg', .88);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error(/hei[cf]/i.test(blob.type + name) ? `${name}: przeglądarka nie odczyta formatu HEIC z iPhone'a – zapisz plik jako JPG lub PNG.`
        : `${name || 'Plik'}: nie udało się odczytać obrazu – zapisz go jako PNG lub JPG.`));
    };
    img.src = url;
  });
}
// Zdjęcie / grafika do planu publikacji: oryginał trafia na serwer bajt w bajt (100% jakości – to ten plik
// pobieramy do publikacji), a aplikacja wyświetla lżejszy podgląd. Mały plik służy od razu za podgląd.
const ORIG_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const blobSize = blob => new Promise(res => {
  const u = URL.createObjectURL(blob), i = new Image();
  i.onload = () => { URL.revokeObjectURL(u); res({ w: i.naturalWidth, h: i.naturalHeight }); };
  i.onerror = () => { URL.revokeObjectURL(u); res({ w: 0, h: 0 }); };
  i.src = u;
});
async function postImageToMedia(file, name) {
  name = name || file.name || 'obraz';
  const f = typedImage(file);
  if (!ORIG_TYPES.includes(f.type)) return fileToMedia(f);  // np. AVIF – tylko przekonwertowana kopia
  const dim = await blobSize(f);
  if (!dim.w) throw new Error(`${name}: nie udało się odczytać obrazu – zapisz go jako PNG lub JPG.`);
  const fd = new FormData(); fd.append('file', f, name); fd.append('name', name);
  let up;
  try { up = await api('POST', '/api/media', fd); } catch (e) { throw new Error(`${name}: ${e.message}`); }
  const base = { id: up.id, type: 'image', name, w: dim.w, h: dim.h, size: f.size, orig: up.url };
  if (f.type === 'image/gif' || (Math.max(dim.w, dim.h) <= 1600 && f.size <= 1.5e6)) return { ...base, src: up.url };
  const prev = await blobToMedia(f, name);
  return { ...base, src: prev.src };
}
function typedImage(file) {
  if (/^(video|audio)\//.test(file.type) || /\.(mp4|mov|avi|webm|mp3|wav|pdf|docx?|xlsx?|zip)$/i.test(file.name || '')) {
    throw new Error(`${file.name}: to nie jest obraz. Wideo i dokumenty dodaj jako link.`);
  }
  if (file.type && file.type !== 'application/octet-stream') return file;
  const ext = ((file.name || '').match(/\.(\w+)$/) || [])[1]?.toLowerCase();
  const guess = { svg: 'image/svg+xml', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif' }[ext] || 'image/jpeg';
  return new File([file], file.name || 'obraz', { type: guess });
}
// pobieranie: oryginał (starsze grafiki mają tylko zmniejszoną kopię), nazwa pliku z klienta, terminu i tematu
const mediaFileId = m => (m?.type === 'image' && ((m.orig || m.src || '').match(/^\/media\/([a-f0-9]{32})$/) || [])[1]) || '';
const dlBase = p => [clientById(p.clientId)?.name, p.date || (p.week ? 'tydzien ' + p.week : ''), p.title].filter(Boolean).join(' ').slice(0, 80);
function dlHref(p, i) {
  const id = mediaFileId(p.media[i]); if (!id) return '';
  const imgs = p.media.filter(mediaFileId).length;
  return `/media/${id}?dl=1&n=${encodeURIComponent(dlBase(p) + (imgs > 1 ? ' ' + pad(p.media.filter(mediaFileId).indexOf(p.media[i]) + 1) : ''))}`;
}
function dlAllHref(p) {
  const ids = p.media.map(mediaFileId).filter(Boolean);
  return ids.length > 1 ? `/media-zip?ids=${ids.join(',')}&n=${encodeURIComponent(dlBase(p))}` : '';
}
const fmtSize = b => b >= 1e6 ? `${(b / 1e6).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1e3))} kB`;
// przyciski pobierania przy treści: jedno zdjęcie albo wszystkie (ZIP) – w edytorze, panelu klienta i podglądzie
function dlBar(p) {
  const n = p.media.filter(mediaFileId).length; if (!n) return '';
  const first = p.media.findIndex(mediaFileId), old = p.media.some(m => mediaFileId(m) && !m.orig);
  return `<div class="dl-bar">${n > 1
    ? `<a class="btn sm" data-act="dl" href="${dlAllHref(p)}" download>⤓ Pobierz wszystkie (${n}) – ZIP</a>`
    : `<a class="btn sm" data-act="dl" href="${dlHref(p, first)}" download>⤓ Pobierz grafikę</a>`}
    <span class="small muted">${old ? 'część grafik wgrano przed zmianą – są w zmniejszonej wersji' : 'oryginalna jakość, gotowe do publikacji'}</span></div>`;
}
// Nie ufamy samemu rozszerzeniu ani typowi z systemu (Windows zapisuje JPG jako .jfif, czasem bez typu) –
// próbujemy odczytać każdy plik, a odrzucamy dopiero ten, którego przeglądarka naprawdę nie otworzy.
function fileToMedia(file, max) {
  if (/^(video|audio)\//.test(file.type) || /\.(mp4|mov|avi|webm|mp3|wav|pdf|docx?|xlsx?|zip)$/i.test(file.name)) {
    return Promise.reject(new Error(`${file.name}: to nie jest obraz. Wideo i dokumenty dodaj jako link.`));
  }
  let blob = file;
  if (!file.type || file.type === 'application/octet-stream') {
    const ext = (file.name.match(/\.(\w+)$/) || [])[1]?.toLowerCase();
    const guess = { svg: 'image/svg+xml', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif' }[ext] || 'image/jpeg';
    blob = new File([file], file.name, { type: guess });  // SVG bez typu nie wyświetli się w <img>
  }
  return blobToMedia(blob, file.name || 'wklejony obraz.png', max);
}
// logo / avatar klienta: kwadratowa, ostra miniatura z zachowaną przezroczystością
async function setClientAvatar(c, file) {
  if (!file) return;
  toast('Wgrywam logo…');
  try { const m = await fileToMedia(file, 512); c.avatar = m.src; save(true); render(); toast('Logo zapisane'); }
  catch (err) { toast(err.message, 6000); }
}
function pickFiles(accept, multiple) {
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple; i.onchange = () => res([...i.files]); i.click(); });
}

/* ================= previews ================= */
function rich(t) {
  return esc(t).replace(/(^|[^&\w])(#[\p{L}\d_]+)/gu, '$1<span class="tag">$2</span>').replace(/(^|\s)(@[\w.]+)/g, '$1<span class="tag">$2</span>');
}
function truncText(t, n, moreLabel) {
  if (!t) return '';
  let cut = n; const lines = t.split('\n'); if (lines.length > 3) cut = Math.min(cut, lines.slice(0, 3).join('\n').length);
  if (t.length <= cut) return rich(t);
  return `<span class="short">${rich(t.slice(0, cut).trimEnd())}</span><span class="more-btn" data-act="expand">… ${moreLabel}</span><span class="full">${rich(t)}</span>`;
}
/* --- media layouts: what each platform really does with several images --- */
const ratioOf = m => m && m.w && m.h ? m.w / m.h : 1;
const clampR = (r, lo, hi) => Math.max(lo, Math.min(hi, r));
const isDoc = f => /karuzel|dokument|pdf/i.test(f || '');
const LINK_FAIL = `this.outerHTML='<div class=ph>🔗 Materiał na Dysku<br><span class=small>podgląd niedostępny – plik musi być udostępniony „każdy z linkiem”</span></div>'`;
function slideHtml(m, i) {
  const t = mediaThumb(m);
  return t ? `<img src="${esc(t)}" alt="" data-act="lb" data-i="${i}" draggable="false" onerror="${LINK_FAIL}">`
    : `<div class="ph">🔗 ${esc(m.name || 'Materiał z linku')}<br><a href="${esc(m.url)}" target="_blank" rel="noopener" class="small">otwórz link</a></div>`;
}
function emptyMedia(p, ratio) {
  return `<div class="p-media" style="aspect-ratio:${ratio || 1}"><div class="sl"><div class="ph">${p.onGraphic ? `<b>Tekst na grafice:</b>\n${esc(p.onGraphic)}` : 'Brak grafiki'}${p.materialBrief ? `\n\n<span class="small">${esc(p.materialBrief)}</span>` : ''}</div></div></div>`;
}
// swipeable slides; kind: '' (Instagram) or 'doc' (LinkedIn document)
function carousel(p, ratio, kind = '') {
  const ms = p.media, n = ms.length;
  const nav = n > 1 ? `<button class="car-btn prev" data-act="car" data-d="-1" hidden aria-label="Poprzedni">‹</button><button class="car-btn next" data-act="car" data-d="1" aria-label="Następny">›</button>` : '';
  return `<div class="car ${kind}" data-pid="${p.id}" data-n="${n}"><div class="car-stage">
    <div class="p-media" style="aspect-ratio:${ratio}">${ms.map((m, i) => `<div class="sl">${slideHtml(m, i)}</div>`).join('')}</div>
    ${nav}${n > 1 ? `<span class="p-count">${kind === 'doc' ? '1 / ' + n : '1/' + n}</span>` : ''}</div>
    ${n > 1 && !kind ? `<div class="p-dots">${ms.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div>`;
}
// Facebook / LinkedIn post with several photos = collage, "+N" on the last tile.
// The big tile goes on top for a landscape/square first photo and on the left for a portrait one.
function collage(p) {
  const ms = p.media, n = ms.length, orient = ratioOf(ms[0]) < .95 ? 'port' : 'land';
  return `<div class="grid-m g${Math.min(n, 5)} ${orient}" data-pid="${p.id}">${ms.slice(0, 5).map((m, i) => `<div class="gi">${slideHtml(m, i)}${i === 4 && n > 5 ? `<span class="more" data-act="lb" data-i="4">+${n - 5}</span>` : ''}</div>`).join('')}</div>`;
}
function previewIG(p, c) {
  const handle = c.igHandle || c.name.toLowerCase().replace(/\s+/g, '.');
  if (isStory(p.format)) {
    const n = p.media.length;
    return `<div class="ig-story car story" data-pid="${p.id}" data-n="${n}">
      <div class="segs">${(n ? p.media : [0]).map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
      <div class="h">${avatar(c, 28)} ${esc(handle)} <span style="font-weight:400;opacity:.8">2 godz.</span></div>
      <div class="car-stage"><div class="p-media">${p.media.map((m, i) => `<div class="sl">${slideHtml(m, i)}</div>`).join('')}</div>
      ${n > 1 ? `<button class="car-btn prev" data-act="car" data-d="-1" hidden>‹</button><button class="car-btn next" data-act="car" data-d="1">›</button>` : ''}</div></div>`;
  }
  // Instagram crops every slide to the first slide's ratio (4:5 … 1.91:1)
  const ratio = isReel(p.format) ? 9 / 16 : clampR(ratioOf(p.media[0]), .8, 1.91);
  return `<div class="phone ig"><div class="p-head">${avatar(c, 32)}<div><div class="nm">${esc(handle)}</div>${isReel(p.format) ? '<div class="sub">Oryginalny dźwięk</div>' : ''}</div><span class="more">···</span></div>
    ${p.media.length ? carousel(p, ratio) : emptyMedia(p, ratio)}
    <div class="p-acts">${ICON.heart}${ICON.comment}${ICON.send}<span class="grow"></span>${ICON.save}</div>
    <div class="p-text" style="padding-bottom:2px"><b>Lubi to 128 osób</b></div>
    <div class="p-text"><b>${esc(handle)}</b> ${truncText(caption(p, 'meta'), 125, 'więcej') || '<span class="faint">Opis posta…</span>'}</div></div>`;
}
function fbMedia(p) {
  const n = p.media.length, vertical = isReel(p.format) || isStory(p.format);
  if (!n) return emptyMedia(p, vertical ? 9 / 16 : 1);
  if (vertical) return carousel(p, 9 / 16);
  // like Meta: an organic Facebook post with several photos is always a collage
  if (n > 1) return collage(p);
  return carousel(p, clampR(ratioOf(p.media[0]), .8, 1.91));
}
function liMedia(p) {
  const n = p.media.length;
  if (!n) return emptyMedia(p, 1.91);
  if (isDoc(p.format)) return `<div class="doc-h"><span>${esc(p.title || 'Dokument')}</span><span>${n} ${n === 1 ? 'strona' : n < 5 ? 'strony' : 'stron'}</span></div>` + carousel(p, clampR(ratioOf(p.media[0]), .56, 1.91), 'doc');
  if (n > 1) return collage(p);
  return carousel(p, clampR(ratioOf(p.media[0]), .56, 1.91));
}
// thumbnails of every slide under the preview – opens the full-size gallery
function slidesStrip(p) {
  if (p.media.length < 2) return '';
  return `<div class="slides" data-pid="${p.id}"><div class="small muted" style="margin-bottom:6px">Wszystkie grafiki (${p.media.length}) – kliknij, aby zobaczyć w pełnym rozmiarze</div>
    <div class="strip">${p.media.map((m, i) => { const t = mediaThumb(m); return t ? `<img src="${esc(t)}" alt="" data-act="lb" data-i="${i}" title="${i + 1}. ${esc(m.name || '')}">` : `<span class="lnk" data-act="lb" data-i="${i}">🔗</span>`; }).join('')}</div></div>`;
}
function previewFB(p, c) {
  const d = p.date ? parseYmd(p.date) : null;
  return `<div class="phone fb"><div class="p-head">${avatar(c, 38)}<div><div class="nm">${esc(c.fbName || c.name)}</div><div class="sub">${d ? `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}${p.time ? ' o ' + esc(p.time) : ''}` : 'data do ustalenia'} · 🌐</div></div><span class="more">···</span></div>
    <div class="p-text">${truncText(caption(p, 'meta'), 240, 'Wyświetl więcej') || '<span class="faint">Opis posta…</span>'}</div>
    ${fbMedia(p)}
    <div class="fb-stats"><span>👍❤️ 86</span><span>12 komentarzy · 4 udostępnienia</span></div>
    <div class="fb-acts"><span>👍 Lubię to!</span><span>💬 Komentarz</span><span>↗ Udostępnij</span></div></div>`;
}
function previewLI(p, c) {
  const t = caption(p, 'li');
  const body = p.format === 'Artykuł' && p.title ? `<b>${esc(p.title)}</b>\n\n` + truncText(t, 210, 'więcej') : truncText(t, 210, 'więcej');
  return `<div class="phone li"><div class="p-head">${avatar(c, 44)}<div><div class="nm">${esc(c.liName || c.name)}</div><div class="sub">${esc(c.liFollowers || '1 000')} obserwujących</div><div class="sub">1 godz. · 🌐</div></div><span class="more">···</span></div>
    <div class="p-text">${body || '<span class="faint">Opis LinkedIn…</span>'}</div>
    ${liMedia(p)}
    <div class="fb-stats" style="border:0"><span>👍💡❤️ 54</span><span>7 komentarzy · 3 udostępnienia</span></div>
    <div class="li-acts"><span>👍 Poleć</span><span>💬 Komentarz</span><span>🔁 Udostępnij</span><span>➤ Wyślij</span></div></div>`;
}
function previewWarnings(p) {
  const w = [];
  if (p.meta) {
    const t = caption(p, 'meta'), tags = (t.match(/#[\p{L}\d_]+/gu) || []).length;
    if (!p.copyMeta.trim() && p.approval !== 'draft') w.push('Brak opisu FB + IG.');
    if (t.length > 2200) w.push(`Instagram: tekst ma ${t.length} znaków (limit 2200).`);
    if (tags > 30) w.push(`Instagram: ${tags} hashtagów (limit 30).`);
    if (p.media.length > 20) w.push('Instagram: karuzela może mieć maks. 20 slajdów.');
    const imgs = p.media.filter(m => m.type === 'image' && m.w);
    if (imgs.length && !isReel(p.format) && !isStory(p.format)) {
      const r0 = ratioOf(imgs[0]);
      if (r0 < .79 || r0 > 1.92) w.push(`Instagram przytnie grafikę do ${r0 < 1 ? '4:5' : '1,91:1'} (obecnie ${imgs[0].w}×${imgs[0].h}).`);
      const odd = imgs.filter((m, i) => i && Math.abs(ratioOf(m) - r0) > .03).length;
      if (Math.abs(r0 - 3 / 4) > .02 && !p.grid) w.push('Siatka profilu pokazuje miniaturę 3:4 – sprawdź kadr w zakładce „Siatka”.');
      if (odd) w.push(`Karuzela: ${odd} ${odd === 1 ? 'slajd ma' : 'slajdy mają'} inne proporcje niż pierwszy – Instagram przytnie je do proporcji pierwszego slajdu.`);
    }
  }
  if (p.li) {
    const t = caption(p, 'li');
    if (!p.copyLi.trim() && p.approval !== 'draft') w.push('Brak opisu LinkedIn.');
    if (t.length > 3000) w.push(`LinkedIn: tekst ma ${t.length} znaków (limit 3000).`);
  }
  return w.length ? `<div class="warnbox">⚠ ${w.join('<br>⚠ ')}</div>` : '';
}
/* --- carousel navigation & full-size gallery --- */
const slidesOf = m => [...m.children];
function slideIndex(m) {
  const s = slidesOf(m), base = s[0]?.offsetLeft || 0; let best = 0, bd = Infinity;
  s.forEach((x, i) => { const d = Math.abs(x.offsetLeft - base - m.scrollLeft); if (d < bd) { bd = d; best = i; } });
  return best;
}
function goSlide(car, i) {
  const m = car.querySelector('.p-media'), s = slidesOf(m);
  i = Math.max(0, Math.min(s.length - 1, i));
  const left = Math.min(s[i].offsetLeft - s[0].offsetLeft, m.scrollWidth - m.clientWidth);
  syncCar(car, i);
  m.scrollTo({ left, behavior: 'smooth' });
  // smooth scrolling + scroll-snap is unreliable in some browsers – make sure we land on the slide
  setTimeout(() => { if (Math.abs(m.scrollLeft - left) > 2) m.scrollLeft = left; }, 450);
}
function syncCar(car, i) {
  const n = +car.dataset.n;
  const cnt = car.querySelector('.p-count'); if (cnt) cnt.textContent = car.classList.contains('doc') ? `${i + 1} / ${n}` : `${i + 1}/${n}`;
  car.querySelectorAll('.p-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
  car.querySelectorAll('.segs i').forEach((d, k) => d.classList.toggle('on', k <= i));
  const pv = car.querySelector('.car-btn.prev'), nx = car.querySelector('.car-btn.next');
  if (pv) pv.hidden = i === 0; if (nx) nx.hidden = i >= n - 1;
}
document.addEventListener('scroll', e => {
  const m = e.target; if (!m.classList?.contains('p-media')) return;
  const car = m.closest('.car'); if (car) syncCar(car, slideIndex(m));
}, true);
const findPost = id => (drawer && drawer.draft.id === id) ? drawer.draft : state.posts.find(p => p.id === id);
let lb = null;
function openLb(pid, i, p0) { const p = p0 || findPost(pid); if (!p?.media.length) return; lb = { p, i: Math.min(i, p.media.length - 1) }; renderLb(); }
function closeLb() { lb = null; $('#lb')?.remove(); }
function renderLb() {
  let el = $('#lb'); if (!el) { el = document.createElement('div'); el.id = 'lb'; document.body.appendChild(el); }
  const { p, i } = lb, n = p.media.length, m = p.media[i], t = m.orig || mediaThumb(m), dl = dlHref(p, i);
  el.innerHTML = `<div class="lb"><div class="lb-bg" data-act="lb-close"></div>
    ${t ? `<img src="${esc(t)}" alt="">` : `<div class="lb-ph">🔗 ${esc(m.name || 'Materiał z linku')}<br><a href="${esc(m.url)}" target="_blank" rel="noopener" style="color:#a5b4fc">otwórz link</a></div>`}
    ${n > 1 ? `<button class="lb-btn lb-prev" data-act="lb-nav" data-d="-1" ${i === 0 ? 'hidden' : ''}>‹</button><button class="lb-btn lb-next" data-act="lb-nav" data-d="1" ${i === n - 1 ? 'hidden' : ''}>›</button>` : ''}
    <button class="lb-btn lb-x" data-act="lb-close" title="Zamknij (Esc)">✕</button>
    ${dl ? `<div class="lb-dl"><a class="btn sm" data-act="dl" href="${dl}" download>⤓ Pobierz</a>${n > 1 && dlAllHref(p) ? `<a class="btn sm" data-act="dl" href="${dlAllHref(p)}" download>⤓ Wszystkie (ZIP)</a>` : ''}</div>` : ''}
    <div class="lb-cap"><b>${i + 1} / ${n}</b>${m.name ? ' · ' + esc(m.name) : ''}${m.w ? ` · ${m.w}×${m.h}` : ''} · pełna grafika bez przycięcia</div></div>`;
}
const pvTabsFor = p => [...(p.meta ? ['ig', ...(isStory(p.format) ? [] : ['grid']), 'fb'] : []), ...(p.li ? ['li'] : [])];
const PV_LABEL = { ig: [ICON.ig, 'Instagram'], fb: [ICON.fb, 'Facebook'], li: [ICON.li, 'LinkedIn'] };
function previewFor(p, c, which) {
  if (which === 'li') return previewLI(p, c);
  if (which === 'grid') return previewGrid(p, c, !!drawer && drawer.draft === p);
  return which === 'fb' ? previewFB(p, c) : previewIG(p, c);
}

/* ================= post editor (drawer) ================= */
function openDrawer(post, isNew) {
  if (!state.clients.length) { toast('Najpierw dodaj klienta'); return openClientModal(); }
  if (!isNew && post.unread) { post.unread = false; save(); }
  const d = structuredClone(post);
  drawer = { draft: d, isNew, pv: pvTabsFor(d)[0], cap: d.meta ? 'meta' : 'li', dirty: false };
  renderDrawer();
}
function closeDrawer(force) {
  if (!drawer) return;
  if (!force && drawer.dirty && !confirm('Masz niezapisane zmiany. Zamknąć bez zapisywania?')) return;
  drawer = null; $('#layer').innerHTML = ''; render();
}
function renderDrawer() {
  const d = drawer.draft, c = clientById(d.clientId) || state.clients[0];
  const opt = (v, cur, label) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(label ?? v)}</option>`;
  const mode = d.date ? 'date' : d.week ? 'week' : 'reserve';
  const capField = drawer.cap === 'li' ? 'copyLi' : 'copyMeta';
  const len = caption(d, drawer.cap).length, lim = drawer.cap === 'li' ? 3000 : 2200;
  const pl = pillarOf(c, d.pillar);
  const weeks = weeksOfMonth(d.month);
  $('#layer').innerHTML = `<div class="overlay" data-act="close-drawer"></div>
  <div class="drawer" role="dialog">
    <div class="drawer-h">${avatar(c, 30)}<h2>${drawer.isNew ? 'Nowa treść' : esc(d.title || 'Edycja treści')}</h2><span class="muted small" style="white-space:nowrap">· ${esc(c.name)}</span>
      <span class="grow"></span>${badge(d.approval)}<button class="btn ghost icon" data-act="close-drawer" title="Zamknij (Esc)">✕</button></div>
    <div class="drawer-b">
      <div class="form">
        <div class="sec">Planowanie</div>
        ${drawer.isNew && state.clients.length > 1 ? `<div class="field"><label>Klient</label><select class="select" data-f="clientId">${state.clients.map(x => opt(x.id, d.clientId, x.name)).join('')}</select></div>` : ''}
        <div class="field"><label>Kanały <span class="hint">· FB i IG mają wspólny opis, LinkedIn osobny</span></label><div class="row wrap">
          <span class="toggle ${d.meta ? 'on' : ''}" data-act="toggle-ch" data-v="meta"><span class="box">${d.meta ? '✓' : ''}</span><span class="ch">${ICON.ig}${ICON.fb}</span>Facebook + Instagram</span>
          <span class="toggle ${d.li ? 'on' : ''}" data-act="toggle-ch" data-v="li"><span class="box">${d.li ? '✓' : ''}</span><span class="ch">${ICON.li}</span>LinkedIn</span></div></div>
        <div class="field"><label>Termin</label><div class="seg">
          <button class="${mode === 'date' ? 'on' : ''}" data-act="dmode" data-v="date">Konkretny dzień</button>
          <button class="${mode === 'week' ? 'on' : ''}" data-act="dmode" data-v="week">Tydzień (dzień do ustalenia)</button>
          <button class="${mode === 'reserve' ? 'on' : ''}" data-act="dmode" data-v="reserve">Rezerwa</button></div></div>
        <div class="three">
          ${mode === 'date' ? `<div class="field"><label>Data publikacji</label><input type="date" class="input" data-f="date" value="${esc(d.date)}"></div>
            <div class="field"><label>Godzina <span class="hint">opcjonalnie</span></label><input type="time" class="input" data-f="time" value="${esc(d.time)}"></div>`
          : `<div class="field"><label>Miesiąc</label><input type="month" class="input" data-f="month" value="${esc(d.month)}"></div>
            ${mode === 'week' ? `<div class="field"><label>Tydzień</label><select class="select" data-f="week">${weeks.map((w, i) => opt(w, d.week, `Tydzień ${i + 1} (${weekRange(w)})`)).join('')}</select></div>` : '<div></div>'}`}
          <div class="field"><label>Format</label><input class="input" data-f="format" list="formats" value="${esc(d.format)}"><datalist id="formats">${FORMATS.map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
        </div>
        <div class="two">
          <div class="field"><label>Filar</label><select class="select" data-f="pillar"><option value="">— bez filaru —</option>${(c.pillars || []).map(p => opt(p.name, d.pillar)).join('')}${d.pillar && !pl ? opt(d.pillar, d.pillar) : ''}</select></div>
          <div class="field"><label>Temat${cpBtn('title')}</label><input class="input" data-f="title" value="${esc(d.title)}" placeholder="np. Optymalizacja kosztów ochrony"></div>
        </div>
        ${pl && (pl.goal || pl.what) ? `<div class="guide" style="margin:-4px 0 12px"><b>${esc(pl.name)}</b>${pl.goal ? ` · cel: ${esc(pl.goal)}` : ''}${pl.what ? `<br>Co publikujemy: ${esc(pl.what)}` : ''}</div>` : ''}
        <div class="field"><label>Założenie / opis pomysłu <span class="hint">· o czym jest post</span>${cpBtn('brief')}</label><textarea class="input" data-f="brief" rows="2" style="min-height:56px">${esc(d.brief)}</textarea></div>

        <div class="sec">Treść${aiUi('data-ai="write-open"', d.copyMeta.trim() || d.copyLi.trim() ? 'Popraw z AI' : 'Napisz z AI', 'btn sm')}</div>
        <div class="captabs">
          ${d.meta ? `<button class="${drawer.cap === 'meta' ? 'on' : ''}" data-act="cap" data-v="meta"><span class="ch">${ICON.ig}${ICON.fb}</span>Opis FB + IG${!d.copyMeta.trim() ? '<span class="dot" title="pusty"></span>' : ''}</button>` : ''}
          ${d.li ? `<button class="${drawer.cap === 'li' ? 'on' : ''}" data-act="cap" data-v="li"><span class="ch">${ICON.li}</span>Opis LinkedIn${!d.copyLi.trim() ? '<span class="dot" title="pusty"></span>' : ''}</button>` : ''}
          <span class="grow"></span>${drawer.cap === 'li' && d.meta ? `<button data-act="copy-meta-li" style="font-weight:500">⧉ Skopiuj z FB + IG</button>` : ''}${cpBtn(capField, 'Kopiuj opis')}${cpBtn('full', 'Kopiuj gotowy tekst do publikacji: opis + CTA + hashtagi', 'Całość')}
        </div>
        <div class="field"><textarea class="input" data-f="${capField}" rows="9" placeholder="Wklej lub napisz opis posta…">${esc(d[capField])}</textarea></div>
        <div class="field"><label>CTA <span class="hint">· dopisywane na końcu opisu</span>${cpBtn('cta')}</label><textarea class="input" data-f="cta" rows="2" style="min-height:44px">${esc(d.cta)}</textarea></div>
        <div class="two">
          <div class="field"><label>Hashtagi ${c.hashtags ? `<button class="btn sm ghost" data-act="add-tags">＋ stałe</button>` : ''}${cpBtn('hashtags')}</label><textarea class="input" data-f="hashtags" rows="2" style="min-height:52px" placeholder="#marka #branża">${esc(d.hashtags)}</textarea></div>
          <div class="field"><label>Oznaczenia <span class="hint">· konta do oznaczenia</span>${cpBtn('mentions')}</label><textarea class="input" data-f="mentions" rows="2" style="min-height:52px" placeholder="@partner, @osoba">${esc(d.mentions)}</textarea></div>
        </div>
        <div class="counter ${len > lim ? 'warn' : ''}" id="counter">${len} / ${lim} znaków (${drawer.cap === 'li' ? 'LinkedIn' : 'Instagram'})</div>

        <div class="sec">Grafika / materiały</div>
        <div class="two">
          <div class="field"><label>Tekst na grafice${cpBtn('onGraphic')}</label><textarea class="input" data-f="onGraphic" rows="2" style="min-height:56px" placeholder="Nagłówek, slajdy karuzeli…">${esc(d.onGraphic)}</textarea></div>
          <div class="field"><label>Materiał – opis <span class="hint">· brief dla grafika</span>${cpBtn('materialBrief')}</label><textarea class="input" data-f="materialBrief" rows="2" style="min-height:56px" placeholder="Co ma być na zdjęciu / grafice">${esc(d.materialBrief)}</textarea></div>
        </div>
        <div class="drop" data-act="upload" id="drop">⬆ Przeciągnij pliki PNG/JPG, kliknij, aby wybrać, lub wklej obraz <b>Ctrl+V</b></div>
        <div class="row" style="margin-top:8px"><input class="input" id="linkIn" placeholder="Link do Dysku Google / WeTransfer / Canva…"><button class="btn" data-act="add-link">Dodaj link</button></div>
        <div class="media-list">${d.media.map((m, i) => { const t = mediaThumb(m); return `<div class="mi">
          ${t ? `<img class="im" src="${esc(t)}" alt="" onerror="this.outerHTML='<div class=im>🔗 link</div>'">` : `<div class="im">🔗 ${esc(m.name || 'link')}</div>`}
          <div class="ctl">${dlHref(d, i) ? `<a data-act="dl" href="${dlHref(d, i)}" download title="Pobierz${m.orig ? ' oryginał' : ''}">⤓</a>` : ''}${i > 0 ? `<button data-act="m-left" data-i="${i}" title="Przesuń w lewo">◀</button>` : ''}<button data-act="m-del" data-i="${i}" title="Usuń">✕</button></div>
          <div class="cap">${i + 1}. ${m.type === 'link' ? `<a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.name || 'link')}</a>` : esc(m.name || '')}</div>
          ${m.type === 'image' ? `<div class="cap q">${m.orig ? `${m.w}×${m.h}${m.size ? ' · ' + fmtSize(m.size) : ''}` : 'zmniejszona'}</div>` : ''}</div>`; }).join('')}</div>
        ${dlBar(d)}

        <div class="sec">Akceptacja i publikacja</div>
        <div class="field"><label>Do potwierdzenia z klientem <span class="hint">· klient zobaczy to pytanie przy poście</span></label><textarea class="input" data-f="toConfirm" rows="2" style="min-height:48px" placeholder="np. Czy liontower.pl to adres nowej strony?">${esc(d.toConfirm)}</textarea></div>
        <div class="two">
          <div class="field"><label>Akceptacja klienta</label><select class="select" data-f="approval">${Object.entries(APPROVAL).map(([k, v]) => opt(k, d.approval, v.label + (k === 'draft' ? ' (niewidoczny dla klienta)' : ''))).join('')}</select></div>
          <div class="field"><label>Publikacja</label><div class="row">
            <select class="select" data-f="published"><option value="0" ${!d.published ? 'selected' : ''}>Oczekuje</option><option value="1" ${d.published ? 'selected' : ''}>Opublikowano</option></select>
            ${d.published ? `<input type="date" class="input" data-f="publishedAt" value="${esc(d.publishedAt)}" title="Faktyczna data publikacji">` : ''}</div>
            ${d.published ? `<div class="small muted" style="margin-top:4px">Plan: ${esc(planLabel(d))}${pubShift(d) ? ` · <b style="color:#92400e">opublikowano ${esc(pubShift(d))}</b>` : ''}</div>` : ''}</div>
        </div>
        ${isClient() ? '' : `<div class="field"><label>Notatka wewnętrzna <span class="hint">· klient jej nie widzi</span></label><textarea class="input" data-f="note" rows="2" style="min-height:48px">${esc(d.note)}</textarea></div>`}

        <div class="sec">Komentarze i uwagi klienta</div>
        ${commentsHtml(d.comments)}
        <div class="row" style="margin-top:10px;align-items:flex-start"><textarea class="input" id="cmIn" rows="2" style="min-height:44px" placeholder="Odpowiedz klientowi lub dodaj komentarz…"></textarea><button class="btn" data-act="add-comment">Wyślij</button></div>
        ${c.tone || c.notes || c.freq ? `<div class="sec">Wytyczne klienta</div><div class="guide">${c.freq ? `<b>Zasady:</b> ${esc(c.freq)}<br>` : ''}${c.tone ? `<b>Ton:</b> ${esc(c.tone)}<br>` : ''}${c.notes ? `<b>Notatki:</b> ${esc(c.notes)}` : ''}</div>` : ''}
      </div>
      <div class="pv" id="pv">${pvPane()}</div>
    </div>
    <div class="drawer-f">
      ${drawer.isNew ? '' : `<button class="btn bad" data-act="del-post">Usuń</button><button class="btn" data-act="dup-post">Duplikuj</button>`}
      <span class="grow"></span><button class="btn" data-act="close-drawer">Anuluj</button><button class="btn primary" data-act="save-post">Zapisz</button>
    </div>
  </div>`;
}
function pvPane() {
  const d = drawer.draft, c = clientById(d.clientId);
  const tabs = pvTabsFor(d);
  if (!tabs.includes(drawer.pv)) drawer.pv = tabs[0];
  return `<div class="seg">${tabs.map(t => `<button class="${drawer.pv === t ? 'on' : ''}" data-act="pv" data-v="${t}"><span class="ch">${PV_LABEL[t][0]}</span>${PV_LABEL[t][1]}</button>`).join('')}</div>`
    + previewWarnings(d) + previewFor(d, c, drawer.pv) + slidesStrip(d)
    + (d.mentions ? `<div class="mentions">Oznaczenia: ${esc(d.mentions)}</div>` : '')
    + `<div class="pv-note">Podgląd poglądowy – realny wygląd może się nieznacznie różnić zależnie od urządzenia.</div>`;
}
function refreshPreview() {
  if (!drawer) return;
  $('#pv').innerHTML = pvPane();
  const d = drawer.draft, len = caption(d, drawer.cap).length, lim = drawer.cap === 'li' ? 3000 : 2200;
  const ct = $('#counter'); if (ct) { ct.textContent = `${len} / ${lim} znaków (${drawer.cap === 'li' ? 'LinkedIn' : 'Instagram'})`; ct.classList.toggle('warn', len > lim); }
}
function commentsHtml(list, forClient) {
  if (!list.length) return `<div class="small muted">Brak komentarzy.</div>`;
  return `<div class="comments">${list.map(m => m.role === 'sys'
    ? `<div class="cm sys"><div class="bub">● ${esc(m.text)} – ${esc(m.author)}, ${fmtTs(m.at)}</div></div>`
    : `<div class="cm ${m.role}"><span class="av" style="width:26px;height:26px;font-size:11px;background:${m.role === 'client' ? '#ea580c' : '#4f46e5'}">${esc(initials(m.author))}</span>
      <div class="bub"><div class="who">${esc(m.author)} <span>${m.role === 'client' ? 'klient' : (forClient ? 'agencja' : 'zespół')} · ${fmtTs(m.at)}</span></div>${esc(m.text).replace(/\n/g, '<br>')}</div></div>`).join('')}</div>`;
}
async function addMedia(files) {
  for (const f of files) {
    try { drawer.draft.media.push(await postImageToMedia(f)); } catch (e) { toast(e.message, 6000); }
  }
  drawer.dirty = true; renderDrawerKeepScroll();
}
function renderDrawerKeepScroll() {
  const s = $('.drawer .form')?.scrollTop || 0;
  renderDrawer();
  const f = $('.drawer .form'); if (f) f.scrollTop = s;
}
function commitDraft() {
  const d = drawer.draft;
  if (d.date) { d.month = d.date.slice(0, 7); d.week = ''; }
  if (d.published && !d.publishedAt) d.publishedAt = TODAY;
  if (!d.published) d.publishedAt = '';
  const i = state.posts.findIndex(p => p.id === d.id);
  if (i >= 0) state.posts[i] = d; else state.posts.push(d);
  save(true);
}

/* ================= client portal ================= */
function viewPortal(token) {
  const c = state.clients.find(x => x.token === token);
  if (!c) return `<div class="portal"><div class="card"><div class="empty"><b>Link jest nieaktywny</b>Poproś agencję o nowy link do podglądu planu.</div></div></div>`;
  document.title = `Plan treści – ${c.name}`;
  const reviewer = getReviewer();
  const inMonth = postsOf(c.id).filter(p => p.approval !== 'draft' && postMonth(p) === ui.month);
  const cnt = k => inMonth.filter(p => p.approval === k).length;
  const list = inMonth.filter(p => ui.portalFilter === 'all' || p.approval === ui.portalFilter);
  const md = monthData(c.id, ui.month);
  const fb = (k, l, n) => `<button class="${ui.portalFilter === k ? 'on' : ''}" data-act="pf" data-v="${k}">${l}${n != null ? ` <span class="faint">${n}</span>` : ''}</button>`;
  const kv = (label, val) => val && val.trim() ? `<div class="kv"><b>${label}</b><div>${esc(val)}</div></div>` : '';
  const card = p => {
    const tabs = pvTabsFor(p);
    return `<div class="card pcard" id="post-${p.id}">
    <div class="l"><div style="display:flex;flex-direction:column;gap:10px;align-items:center;width:100%">
      ${tabs.length > 1 ? `<div class="seg">${tabs.map((t, i) => `<button class="${i ? '' : 'on'}" data-act="ppv" data-id="${p.id}" data-v="${t}"><span class="ch">${PV_LABEL[t][0]}</span>${PV_LABEL[t][1]}</button>`).join('')}</div>` : ''}
      <div data-pv="${p.id}" style="display:flex;justify-content:center;width:100%">${previewFor(p, c, tabs[0])}</div>${slidesStrip(p)}</div></div>
    <div class="r">
      <div class="meta"><span class="when">${p.date ? `${fmtDay(p.date)}${p.time ? ', ' + esc(p.time) : ''}` : p.week ? `Tydzień ${weekNo(p.week, postMonth(p))} (${weekRange(p.week)})${p.published ? '' : ' · dzień do ustalenia'}` : 'Rezerwa'}</span><span class="grow"></span>${badge(p.approval)}${p.published ? `<span class="badge s-pub" title="${pubShift(p) ? esc('Opublikowano ' + pubShift(p)) : ''}">Opublikowano ${p.publishedAt ? fmtDay(p.publishedAt) : ''}</span>` : ''}</div>
      <div class="meta small muted"><span class="ch">${chIcons(p)} ${chLabel(p)}</span>· ${esc(p.format)}${p.pillar ? ' · ' + pillarChip(c, p.pillar) : ''}</div>
      ${p.title ? `<div style="font-weight:650;font-size:15px">${esc(p.title)}</div>` : ''}
      ${p.toConfirm ? `<div class="ask"><b>❓ Do potwierdzenia:</b> ${esc(p.toConfirm)}</div>` : ''}
      ${kv('Założenie', p.brief)}${kv('Tekst na grafice', p.onGraphic)}${kv('Oznaczenia', p.mentions)}
      ${p.media.filter(m => m.type === 'link').map(m => `<a class="small" href="${esc(m.url)}" target="_blank" rel="noopener">🔗 ${esc(m.name || 'Materiał')} – otwórz</a>`).join('')}
      ${dlBar(p)}
      <div class="approve-bar">
        <button class="btn ok" data-act="c-accept" data-id="${p.id}" ${p.approval === 'accepted' ? 'disabled' : ''}>✓ ${p.approval === 'accepted' ? 'Zaakceptowano' : 'Akceptuję'}</button>
        <button class="btn bad" data-act="c-changes" data-id="${p.id}">✎ Poproś o zmiany</button>
      </div>
      <div><div class="small" style="font-weight:600;margin-bottom:8px">Uwagi i komentarze</div>${commentsHtml(p.comments, true)}</div>
      <div class="row" style="align-items:flex-start"><textarea class="input" data-cin="${p.id}" rows="2" style="min-height:44px" placeholder="Napisz uwagę do tej treści…"></textarea><button class="btn" data-act="c-comment" data-id="${p.id}">Wyślij</button></div>
    </div></div>`;
  };
  let listHtml = '';
  weeksOfMonth(ui.month).forEach((w, i) => {
    const wp = sortPosts(list.filter(p => postWeek(p) === w)); if (!wp.length) return;
    listHtml += `<div class="pweek"><h3>Tydzień ${i + 1}</h3><span class="muted small">${weekRange(w)}</span>${md.weeks[w] ? `<span class="muted">· ${esc(md.weeks[w])}</span>` : ''}</div>` + wp.map(card).join('');
  });
  const res = sortPosts(list.filter(p => !postWeek(p)));
  if (res.length) listHtml += `<div class="pweek"><h3>Rezerwa</h3><span class="muted small">posty zapasowe do podmiany</span></div>` + res.map(card).join('');
  return `<div class="portal-top"><div class="in">${avatar(c, 36)}<div><div style="font-weight:650">${esc(c.name)}</div><div class="small muted">Plan treści do akceptacji</div></div>
    <span class="grow"></span><label class="small muted row">Twoje imię <input class="input" style="width:170px" data-act-input="reviewer" value="${esc(reviewer)}" placeholder="np. Anna Nowak"></label></div></div>
  <div class="portal">
    <div class="notice">Sprawdź zaplanowane treści. Przy każdej możesz kliknąć <b>Akceptuję</b> albo <b>Poproś o zmiany</b> i dopisać uwagi. Agencja zobaczy je od razu.</div>
    <div class="toolbar">
      <div class="monthnav"><button class="btn icon" data-act="month" data-d="-1">‹</button><div class="label">${monthLabel(ui.month)}</div><button class="btn icon" data-act="month" data-d="1">›</button></div>
      <div class="grow"></div>
      <div class="seg">${fb('all', 'Wszystkie', inMonth.length)}${fb('pending', 'Do akceptacji', cnt('pending'))}${fb('changes', 'Do poprawy', cnt('changes'))}${fb('accepted', 'Zaakceptowane', cnt('accepted'))}</div>
      <div class="seg"><button class="${ui.portalView === 'list' ? 'on' : ''}" data-act="pview" data-v="list">Lista</button><button class="${ui.portalView === 'cal' ? 'on' : ''}" data-act="pview" data-v="cal">Kalendarz</button></div>
    </div>
    ${pillarsBar(c, inMonth)}
    ${md.notes ? `<div class="card" style="margin-bottom:14px"><div class="card-b"><div class="small" style="font-weight:650;margin-bottom:6px">Uwagi do planu</div><div class="small" style="white-space:pre-wrap;line-height:1.55">${esc(md.notes)}</div></div></div>` : ''}
    ${ui.portalView === 'cal' ? calendarGrid(c, inMonth, ui.month, false) : (listHtml || `<div class="card"><div class="empty"><b>Brak treści w tym widoku</b>Zmień miesiąc lub filtr.</div></div>`)}
  </div>`;
}
function getReviewer() { try { return localStorage.getItem('planer-reviewer') || ''; } catch { return ''; } }
function setReviewer(v) { try { localStorage.setItem('planer-reviewer', v); } catch {} }
function needReviewer() {
  let r = getReviewer().trim();
  if (!r) { r = (prompt('Podaj swoje imię i nazwisko – agencja zobaczy, kto zostawił uwagę:') || '').trim(); if (r) setReviewer(r); }
  return r;
}
async function clientAction(id, kind, btn) {
  const p = state.posts.find(x => x.id === id); if (!p) return;
  const box = $(`[data-cin="${id}"]`); const text = (box?.value || '').trim();
  if (kind === 'changes' && !text) { box?.focus(); if (box) box.style.borderColor = '#ef4444'; toast('Opisz, co mamy zmienić'); return; }
  if (kind === 'comment' && !text) return;
  const who = needReviewer(); if (!who) return;
  if (btn) btn.disabled = true;
  try {
    const np = await api('POST', `/api/p/${PORTAL_TOKEN}/posts/${id}`, { kind, text, author: who });
    state.posts[state.posts.indexOf(p)] = { comments: [], media: [], ...np };
    render();
    toast(kind === 'accept' ? 'Dziękujemy! Treść zaakceptowana.' : kind === 'changes' ? 'Uwagi wysłane do agencji.' : 'Komentarz dodany.');
    $(`#post-${id}`)?.scrollIntoView({ block: 'nearest' });
  } catch (e) { toast(e.message, 5000); if (btn) btn.disabled = false; }
}

/* ================= modals ================= */
function modal(html, wide) {
  closeModal();
  modalOpen = true;
  const w = document.createElement('div'); w.id = 'modal';
  w.innerHTML = `<div class="overlay top" data-act="close-modal"></div><div class="modal ${wide ? 'wide' : ''}">${html}</div>`;
  document.body.appendChild(w);
  setTimeout(() => w.querySelector('input:not([type=checkbox])')?.focus(), 30);
}
function closeModal() { $('#modal')?.remove(); modalOpen = false; }
function openClientModal() {
  modal(`<div class="modal-h"><h2 style="font-size:18px">Nowy klient</h2></div>
    <div class="modal-b"><div class="field"><label>Nazwa klienta</label><input class="input" id="ncName" placeholder="np. Kawiarnia Ziarno"></div>
    <div class="two"><div class="field"><label>Instagram (bez @)</label><input class="input" id="ncIg"></div><div class="field"><label>LinkedIn – nazwa strony</label><input class="input" id="ncLi"></div></div>
    <div class="small muted">Filary i resztę ustawień uzupełnisz w zakładce „Profil, filary i ustawienia” albo zaimportujesz z Excela.</div></div>
    <div class="modal-f"><button class="btn" data-act="close-modal">Anuluj</button><button class="btn primary" data-act="create-client">Dodaj klienta</button></div>`);
}
function openShareModal(c) {
  const url = shareUrl(c);
  modal(`<div class="modal-h"><h2 style="font-size:18px">Link dla klienta – ${esc(c.name)}</h2></div>
    <div class="modal-b">
      <p class="muted" style="margin-top:0">Klient zobaczy tylko treści tego profilu (bez szkiców i notatek wewnętrznych), pytania „do potwierdzenia” i uwagi do planu. Może akceptować treści i dodawać uwagi. Nie musi zakładać konta.</p>
      <div class="row"><input class="input" id="shareUrl" value="${esc(url)}" readonly><button class="btn primary" data-act="copy-link">Kopiuj</button></div>
      <div class="small muted" style="margin-top:10px">Każdy, kto ma ten link, zobaczy plan tego klienta. Jeśli link trafi do niewłaściwej osoby, wygeneruj nowy – stary przestanie działać.</div>
    </div>
    <div class="modal-f"><button class="btn ghost" data-act="regen-token" data-id="${c.id}" title="Stary link przestanie działać">↻ Nowy link</button><span class="grow"></span>
      <a class="btn" href="${esc(url)}" target="_blank" rel="noopener">Otwórz jako klient ↗</a><button class="btn" data-act="close-modal">Zamknij</button></div>`);
}

/* ================= Excel: library ================= */
async function loadExcelJS() {
  if (window.ExcelJS) return;
  await new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
    s.onload = res; s.onerror = () => rej(new Error('Nie udało się wczytać obsługi Excela (sprawdź internet).'));
    document.head.appendChild(s);
  });
}

/* ================= Excel: wspólny schemat importu i eksportu =================
   Zakładki: „Czerwiec 2026” (Facebook + Instagram), „LinkedIn – Czerwiec 2026”, „Opis filarów”.
   Kolumny A–K jak w szablonie agencji, L–R to dane z aplikacji. R (ukryta) = ID treści: łączy wiersz
   z zakładki FB + IG z wierszem z zakładki LinkedIn w jedną treść przy imporcie. */
const XLS_COLS = [
  ['DATA', 16], ['FORMAT', 14], ['FILAR', 26], ['TEMAT', 40], ['OPIS POSTA', 48], ['TREŚĆ POSTA', 85], ['CTA', 28], ['OZNACZENIA', 18], ['HASZTAGI', 22],
  ['MATERIAŁ — OPIS', 30], ['MATERIAŁ — PLIKI / LINKI', 61],
  ['GODZINA', 10], ['TEKST NA GRAFICE', 30], ['DO POTWIERDZENIA', 30], ['STATUS AKCEPTACJI', 16], ['UWAGI KLIENTA', 40], ['PUBLIKACJA', 18], ['ID TREŚCI', 12],
];
const XLS_APP_COL = 12;   // od kolumny L zaczynają się dane z aplikacji
const XLS = { dark: 'FF2C2C2C', gold: 'FFDA9E3C', brown: 'FF561C0C', grey: 'FFF2F2F2', cream: 'FFF7F2EA', app: 'FF43337B', reserve: 'FFD9D9D9', text: 'FF333333' };
const XLS_UNDATED = 'W TYGODNIU';
// zakładka „Opis filarów”: wiersze etykieta | wartość i bloki tekstu pod nagłówkiem
const PROFILE_ROWS = [['Zasady i częstotliwość', 'freq', /ZASADY|CZĘSTOTLIW|KANAŁY|RYTM/], ['Ton komunikacji', 'tone', /^TON/], ['Grupa docelowa', 'audience', /^GRUPA/], ['Stałe hashtagi', 'hashtags', /HA(SZ|SH)TAG/]];
const PILLAR_ROWS = [['Cel filaru', 'goal', /^CEL/], ['Grupa docelowa', 'audience', /^GRUPA/]];
const PILLAR_BLOCKS = [['OPIS', 'desc', /^OPIS$/], ['CO PUBLIKUJEMY', 'what', /^CO PUBLIKUJEMY/], ['PRZYKŁADY TEMATÓW', 'examples', /^PRZYKŁADY/],
  ['CZEGO UNIKAĆ I NAJCZĘSTSZE BŁĘDY', 'avoid', /^CZEGO UNIKA/], ['REKOMENDACJE', 'tips', /^REKOMENDACJE/]];
const pillarShort = s => String(s || '').replace(/^filar\s*\d+\s*[:\-–—]\s*/i, '');   // „Filar 1: Głos eksperta” → „Głos eksperta”
const pillarBase = s => pkey(pillarShort(s));

/* ================= Excel: import ================= */
const FIELDS = {
  skip: 'Pomiń', date: 'Data', time: 'Godzina', format: 'Format', pillar: 'Filar', title: 'Temat', brief: 'Założenie / opis pomysłu', goal: 'Cel (do założenia)',
  copyMeta: 'Opis FB + IG', copyLi: 'Opis LinkedIn', onGraphic: 'Tekst na grafice', cta: 'CTA', hashtags: 'Hashtagi', mentions: 'Oznaczenia',
  materialBrief: 'Materiał – opis', media: 'Materiał – pliki / linki', toConfirm: 'Do potwierdzenia', clientComment: 'Uwagi klienta (→ komentarz)', note: 'Notatka wewnętrzna',
  approval: 'Status akceptacji', published: 'Publikacja (status)', pid: 'ID treści (łączy FB + IG z LinkedIn)',
};
const norm = s => String(s ?? '').toUpperCase().replace(/[—–]/g, '-').replace(/\s+/g, ' ').trim();
const MONTH_NORM = ['STYCZEN', 'LUTY', 'MARZEC', 'KWIECIEN', 'MAJ', 'CZERWIEC', 'LIPIEC', 'SIERPIEN', 'WRZESIEN', 'PAZDZIERNIK', 'LISTOPAD', 'GRUDZIEN'];
function monthFromText(s) {
  const t = String(s || '').toUpperCase().replace(/Ł/g, 'L').normalize('NFD').replace(/[̀-ͯ]/g, '');
  const i = MONTH_NORM.findIndex(m => new RegExp('\\b' + m + '\\b').test(t)); const y = t.match(/\b(20\d\d)\b/);
  return i >= 0 && y ? `${y[1]}-${pad(i + 1)}` : '';
}
function rawVal(v) { return v && typeof v === 'object' && !(v instanceof Date) && 'result' in v ? v.result : v; }
function cellText(v) {
  v = rawVal(v);
  if (v == null) return '';
  if (v instanceof Date) return ymd(new Date(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()));
  if (typeof v === 'object') {
    if (v.richText) return v.richText.map(t => t.text).join('');
    if (v.text != null) return cellText(v.text);
    if (v.hyperlink) return v.hyperlink;
    return '';
  }
  return String(v);
}
function cellLinks(v) {
  const out = []; v = rawVal(v);
  if (v && typeof v === 'object' && v.hyperlink) out.push(v.hyperlink);
  (cellText(v).match(/https?:\/\/[^\s"<>]+/g) || []).forEach(u => out.push(u.replace(/[),.;]+$/, '')));
  return [...new Set(out)];
}
function parseDateCell(v) {
  v = rawVal(v);
  if (v instanceof Date) return ymd(new Date(v.getUTCFullYear(), v.getUTCMonth(), v.getUTCDate()));
  const s = cellText(v);
  let m = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return m[0];
  m = s.match(/\b(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})\b/); if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  return '';
}
function guessField(h, layout, ch) {
  const n = norm(h);
  if (/^DATA/.test(n)) return 'date';
  if (/^GODZ/.test(n)) return 'time';
  if (/^ID TREŚCI/.test(n)) return 'pid';
  if (/^STATUS AKCEPTACJI/.test(n)) return 'approval';
  if (/^PUBLIKACJA/.test(n)) return 'published';
  if (/^TEKST NA GRAFICE/.test(n)) return 'onGraphic';
  if (n === 'FORMAT') return 'format';
  if (/^FILAR/.test(n)) return 'pillar';
  if (n === 'TEMAT') return 'title';
  if (/LINKEDIN/.test(n) && /OPIS|TREŚĆ/.test(n)) return 'copyLi';
  if (/(FB|IG|INSTAGRAM|FACEBOOK)/.test(n) && /OPIS|TREŚĆ/.test(n)) return 'copyMeta';
  if (/^KIERUNKI/.test(n)) return 'brief';
  if (n === 'CEL') return 'goal';
  if (/^MATERIA\S* ?-? ?(PLIK|LINK)|^MATERIAŁY GRAFICZNE/.test(n)) return 'media';
  if (/^MATERIA/.test(n)) return 'materialBrief';
  if (/^DO POTWIERDZENIA/.test(n)) return 'toConfirm';
  if (/^(KOMENTARZ|KOREKTA|UWAGI|AKCEPTACJA)/.test(n)) return 'clientComment';
  if (n === 'CTA') return 'cta';
  if (/^HA(SZ|SH)TAG/.test(n)) return 'hashtags';
  if (/^OZNACZENIA/.test(n)) return 'mentions';
  if (/^TREŚĆ POSTA/.test(n)) return layout === 'see' ? 'onGraphic' : (ch === 'li' ? 'copyLi' : 'copyMeta');
  if (/^OPIS/.test(n)) return layout === 'lion' ? 'brief' : (ch === 'li' ? 'copyLi' : 'copyMeta');
  return 'skip';
}
function parsePillarLine(t) {
  const s = String(t).replace(/^.*?FILARY KOMUNIKACJI\s*:?/i, '');
  return s.split('|').map(x => x.trim()).filter(Boolean).map(x => {
    const m = x.match(/^\(?\s*(\d+)\s*\)\s*(.+)$/); if (!m) return null;
    const [name, ...rest] = m[2].split(/\s*[—–]\s*|,\s*/);
    return { num: +m[1], name: name.trim(), desc: rest.join(', ').trim() };
  }).filter(Boolean);
}
const addText = (a, b) => a ? a + '\n' + b : b;
// "Opis filarów": tytuł, wstęp, PROPORCJE I RYTM (etykieta | wartość), potem FILAR n z opisem, polami i blokami tekstu
function parsePillarSheet(rows, pillars, profile) {
  let cur = null, expect = null, sec = 'intro', hint = '';
  rows.forEach(row => {
    const cs = [...row.cells.values()], t = cs[0].t, n = norm(t).replace(/:$/, '');
    const v = cs.slice(1).map(x => x.t).join('\n'), inline = v || (t.includes(':') ? t.replace(/^[^:]*:\s*/, '') : '');
    if (/PLAN TREŚCI/.test(n) && !cur) { hint = t.replace(/^.*PLAN TREŚCI\s*/i, '').trim(); return; }
    if (/NA KTÓRYCH OPIERAMY/.test(n)) return;
    const m = t.match(/^FILAR\s*(\d+)\s*[-–—:]\s*(.+)$/i);
    if (m) { cur = { num: +m[1], name: `Filar ${m[1]}: ${sentence(m[2].trim())}`, goal: '', audience: '', desc: '', what: '', examples: '', avoid: '', tips: '' }; pillars.push(cur); expect = null; return; }
    if (/^PROPORCJE/.test(n)) { cur = null; sec = 'rhythm'; return; }
    if (cur) {
      const pr = PILLAR_ROWS.find(x => x[2].test(n));
      if (pr) { cur[pr[1]] = inline; expect = null; return; }
      const pb = PILLAR_BLOCKS.find(x => x[2].test(n));
      if (pb) { expect = pb[1]; if (inline) cur[expect] = addText(cur[expect], inline); return; }
      if (cs[0].b && cs.length === 1) { cur = null; sec = 'extra'; profile.strategy = addText(profile.strategy, '\n' + t); return; }
      cur[expect || 'desc'] = addText(cur[expect || 'desc'], [t, v].filter(Boolean).join(' '));
      return;
    }
    const pr = sec === 'rhythm' && PROFILE_ROWS.find(x => x[2].test(n));
    if (pr) { if (v) profile[pr[1]] = addText(profile[pr[1]], v); return; }
    if (cs[0].b && cs.length === 1 && sec !== 'intro') { sec = 'extra'; profile.strategy = addText(profile.strategy, '\n' + t); return; }
    if (sec === 'rhythm' && v) { profile.freq = addText(profile.freq, `${t}: ${v}`); return; }
    profile.strategy = addText(profile.strategy, [t, v].filter(Boolean).join(' '));
  });
  profile.strategy = (profile.strategy || '').trim();
  return hint;
}
function analyzeWorkbook(wb, fileName) {
  const sheets = [], pillars = [], profile = {}; let clientHint = '';
  // ten sam filar z linii „FILARY KOMUNIKACJI” i z zakładki „Opis filarów” – łączymy po numerze, nazwa z linii (jest dokładna)
  const addPillar = (p, fromLine) => {
    const ex = p.num && pillars.find(x => x.num === p.num);
    if (!ex) { pillars.push(p); return; }
    Object.keys(p).forEach(k => { if (p[k] && !ex[k]) ex[k] = p[k]; });
    if (fromLine) ex.name = p.name;
  };
  wb.eachSheet(ws => {
    const rows = [];
    ws.eachRow({ includeEmpty: false }, (row, r) => {
      const cells = new Map();
      row.eachCell({ includeEmpty: false }, (cell, c) => {
        if (cell.isMerged && cell.master !== cell) return;
        const t = cellText(cell.value); if (!t.trim()) return;
        cells.set(c, { v: cell.value, t: t.trim(), b: !!cell.font?.bold });
      });
      if (cells.size) rows.push({ r, cells, first: [...cells.entries()][0] });
    });
    const sh = { name: ws.name, ws, type: 'skip', rows: [], headers: [], map: {}, channel: 'meta', sheetMonth: monthFromText(ws.name), on: false, images: [] };
    const hi = rows.findIndex(row => [...row.cells.values()].some(x => /^DATA/.test(norm(x.t))) && [...row.cells.values()].some(x => norm(x.t) === 'TEMAT'));
    if (hi < 0) {
      if (rows.some(r => /^FILAR\s*\d+\s*[-–—:]/i.test(r.first[1].t))) {
        sh.type = 'pillars'; sh.on = true;
        const found = [];
        clientHint = parsePillarSheet(rows, found, profile) || clientHint;
        found.forEach(p => addPillar(p, false));
        sh.info = `${found.length} filarów` + (Object.values(profile).some(Boolean) ? ' i zasady komunikacji' : '');
      }
      sheets.push(sh); return;
    }
    sh.type = 'plan'; sh.on = !!monthFromText(ws.name + ' 2000') || /linkedin/i.test(ws.name);
    const before = rows.slice(0, hi).map(r => [...r.cells.values()].map(x => x.t).join(' '));
    before.forEach(t => { if (/FILARY KOMUNIKACJI/i.test(t)) parsePillarLine(t).forEach(p => addPillar(p, true)); if (!sh.sheetMonth) sh.sheetMonth = monthFromText(t); });
    if (/linkedin/i.test(ws.name) || before.some(t => /^LINKEDIN$/i.test(t.trim()))) sh.channel = 'li';
    const hdr = rows[hi];
    sh.headers = [...hdr.cells.entries()].map(([c, x]) => ({ c, text: x.t }));
    const hn = sh.headers.map(h => norm(h.text));
    const layout = hn.some(n => /LINKEDIN|FB|IG/.test(n) && /OPIS/.test(n)) ? 'see' : (hn.some(n => /^TREŚĆ POSTA/.test(n)) && hn.some(n => /^OPIS/.test(n)) ? 'lion' : 'plain');
    sh.layout = layout;
    sh.headers.forEach(h => { sh.map[h.c] = guessField(h.text, layout, sh.channel); });
    sh.rows = rows.slice(hi + 1);
    sh.images = ws.getImages().map(im => ({ row: Math.floor((im.range?.tl?.nativeRow ?? im.range?.tl?.row ?? -1)) + 1, imageId: im.imageId }));
    sheets.push(sh);
  });
  return { fileName, sheets, pillars, profile, clientHint };
}
function matchPillar(str, list) {
  const s = String(str || '').trim(); if (!s) return '';
  const num = (s.match(/^\(?\s*(\d+)\s*\)/) || s.match(/FILAR\s*(\d+)/i) || [])[1];
  if (num) { const p = list.find(x => x.num === +num); if (p) return p.name; }
  const k = pkey(s.replace(/^\(\s*\d+\s*\)\s*/, ''));
  const p = list.find(x => pkey(x.name) === k) || list.find(x => k && (pkey(x.name).includes(k) || k.includes(pkey(x.name))));
  return p ? p.name : sentence(s.replace(/^\(\s*\d+\s*\)\s*/, ''));
}
// client remark → status: "ok…/super…" = accepted, asks for changes = to fix, anything else stays to accept
function commentStatus(t) {
  if (!t || !t.trim()) return 'pending';
  const s = t.trim().toLowerCase();
  const positive = /^(ok\b|okej|okay|super|świetn|akcept|zatwierdz|tak\b|👍)/.test(s);
  const change = /popraw|zmie[nń]|dopis|usu[nń]|zamiast|inaczej|błąd|skróć|przerób|innym razem|nie publik/.test(s);
  if (positive && !(change && /\bale\b|jednak/.test(s))) return 'accepted';
  return change ? 'changes' : 'pending';
}
function buildSheet(sh, pillars) {
  const fieldCols = f => Object.keys(sh.map).filter(c => sh.map[c] === f).map(Number);
  const val = (row, f) => fieldCols(f).map(c => row.cells.get(c)?.t).filter(Boolean).join('\n\n');
  const dateCol = fieldCols('date')[0];
  const sections = [], posts = [], notes = []; let cur = null, mode = 'plan', fixes = 0;
  const rowText = row => [...row.cells.values()].map(x => x.t).join(' · ');
  for (const row of sh.rows) {
    const ft = norm(row.first[1].t);
    if (/^UWAGI OPERACYJNE/.test(ft)) { mode = 'notes'; continue; }
    if (mode === 'notes') { notes.push(rowText(row)); continue; }
    if (/^(LEGENDA|STRUKTURA)/.test(ft)) { mode = 'skip'; continue; }
    if (mode === 'skip') continue;
    if (/^TYDZIE/.test(ft)) {
      const n = +(ft.match(/TYDZIE\S*\s*(\d+)/) || [])[1] || null;
      const full = [...row.cells.values()].map(x => x.t).join(' | ');
      const rg = full.match(/(\d{1,2})(?:\.(\d{1,2}))?\s*[-–]\s*(\d{1,2})\.(\d{1,2})/);
      const clean = s => { s = s.replace(/\b(DATA|TEMAT)\s*:/gi, '').replace(/^[\s|·:]+|[\s|·:]+$/g, '').trim(); return /^\d{1,2}\s*[-–]\s*\d{1,2}\.?\s*[\p{L}\d.]*$/u.test(s) ? '' : s; };
      const inA = clean(row.first[1].t.replace(/^TYDZIE\S*\s*\d*\s*(\([^)]*\))?\s*[:|]?\s*/i, ''));
      // „TYDZIEŃ 1: DATA: 1.06 – 7.06 | TEMAT: …” – temat to wszystko po „TEMAT:”
      const theme = /TEMAT\s*:/i.test(full) ? full.replace(/^[\s\S]*?TEMAT\s*:/i, '').replace(/^[\s|·:]+|[\s|·:]+$/g, '').trim()
        : [inA, ...[...row.cells.entries()].slice(1).map(([, x]) => clean(x.t))].filter(Boolean).join(' · ');
      cur = { n, rg: rg ? { d: +rg[1], m: +(rg[2] || rg[4]) } : null, theme, posts: [] }; sections.push(cur); continue;
    }
    if (/^REZERWA\s*(\||$)/.test(ft)) { cur = { reserve: true, posts: [] }; sections.push(cur); continue; }
    const dcell = dateCol != null ? row.cells.get(dateCol) : null;
    const date = dcell ? parseDateCell(dcell.v) : '';
    const isRes = dcell && /^REZERWA/i.test(dcell.t);
    const undated = dcell && /^(W TYGODNIU|DO USTALENIA|BEZ DATY|BEZ DNIA)/i.test(dcell.t);
    if (dcell && !date && !isRes && !undated) { cur = { n: null, theme: rowText(row), posts: [] }; sections.push(cur); continue; }
    const hasContent = ['title', 'copyMeta', 'copyLi', 'brief', 'onGraphic'].some(f => val(row, f));
    const slot = !hasContent && val(row, 'format');   // empty planned slot, e.g. "REZERWA 1 | POST"
    if (!hasContent && !slot) { if (!dcell) notes.push(rowText(row)); continue; }
    if (!val(row, 'format') && !val(row, 'title') && !date) { notes.push(rowText(row)); continue; }
    const comment = val(row, 'clientComment');
    const status = Object.keys(APPROVAL).find(k => norm(APPROVAL[k].label) === norm(val(row, 'approval')));
    const pub = val(row, 'published'), published = /^OPUBLIKOWAN/i.test(pub);
    const fmt = val(row, 'format');
    const brief = [val(row, 'brief'), val(row, 'goal') && 'Cel: ' + val(row, 'goal')].filter(Boolean).join('\n');
    const p = {
      _row: row.r, _sec: isRes ? null : cur, _res: isRes || !!cur?.reserve, date,
      time: val(row, 'time'), format: fmt ? sentence(fmt.split('\n')[0]) : 'Post', pillar: matchPillar(val(row, 'pillar'), pillars), title: val(row, 'title'),
      brief, copyMeta: sh.channel === 'li' ? '' : val(row, 'copyMeta'), copyLi: val(row, 'copyLi') || (sh.channel === 'li' ? val(row, 'copyMeta') : ''),
      onGraphic: val(row, 'onGraphic'), cta: val(row, 'cta'), hashtags: val(row, 'hashtags'), mentions: val(row, 'mentions'), materialBrief: val(row, 'materialBrief'),
      toConfirm: val(row, 'toConfirm'), note: val(row, 'note'),
      links: fieldCols('media').flatMap(c => cellLinks(row.cells.get(c)?.v)), comment, pid: val(row, 'pid'),
      approval: status || (slot ? 'draft' : commentStatus(comment)),
      published, publishedAt: published ? parseDateCell(pub) : '',
    };
    posts.push(p); cur?.posts?.push(p);
  }
  // month: majority of dates, else sheet name / title
  const cnt = {}; posts.filter(p => p.date).forEach(p => { const k = p.date.slice(0, 7); cnt[k] = (cnt[k] || 0) + 1; });
  const month = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || sh.sheetMonth || TODAY.slice(0, 7);
  // fix typos in year (e.g. 17.08.2024 in a sheet for August 2026)
  posts.forEach(p => { if (p.date && p.date.slice(5, 7) === month.slice(5, 7) && p.date.slice(0, 4) !== month.slice(0, 4)) { p.date = month.slice(0, 4) + p.date.slice(4); fixes++; } });
  // resolve week sections → monday
  const weeks = {};
  const ws = weeksOfMonth(month);
  sections.forEach(s => {
    if (s.reserve) return;
    const dated = s.posts.find(p => p.date);
    if (dated) s.mon = mondayOf(dated.date);
    else if (s.rg) s.mon = mondayOf(`${+month.slice(0, 4) - (s.rg.m === 12 && month.endsWith('-01') ? 1 : 0)}-${pad(s.rg.m)}-${pad(s.rg.d)}`);
  });
  const ref = sections.find(s => s.mon && s.n);
  sections.forEach(s => {
    if (s.reserve || s.mon || !s.n) return;
    if (ref) s.mon = ymd(addDays(parseYmd(ref.mon), 7 * (s.n - ref.n)));
    else { const firstMon = ws.find(w => w >= month + '-01') || ws[0]; s.mon = ymd(addDays(parseYmd(firstMon), 7 * (s.n - 1))); }
  });
  sections.forEach(s => { if (s.mon && s.theme) weeks[s.mon] = s.theme; else if (!s.reserve && s.theme && !s.n) notes.unshift('Sekcja: ' + s.theme); });
  posts.forEach(p => { p.month = p.date ? p.date.slice(0, 7) : month; p.week = !p.date && !p._res && p._sec?.mon ? p._sec.mon : ''; });
  return { month, posts, weeks, notes: notes.join('\n'), fixes,
    images: sh.images.filter(im => posts.some(p => Math.abs(p._row - im.row) <= 2)).length, comments: posts.filter(p => p.comment).length };
}
async function startImport(file, presetClient) {
  try {
    toast('Wczytuję plik…');
    await loadExcelJS();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await file.arrayBuffer());
    const an = analyzeWorkbook(wb, file.name);
    an.wb = wb;
    const guessName = an.clientHint || file.name.replace(/\.xlsx?$/i, '').replace(/^(v\d+\s*-\s*)?(\d+_\d+_)?/i, '').replace(/_?plan_?publikacji_?\d*(_v\d+)?/i, '').replace(/^SM_plan\s*/i, '').replace(/[_]+/g, ' ').trim();
    const existing = presetClient || state.clients.find(c => guessName && pkey(c.name) === pkey(guessName))?.id || '';
    imp = { an, client: existing || '__new', newName: guessName || file.name.replace(/\.xlsx?$/i, '').replace(/_/g, ' '), replace: true, busy: false };
    renderImport();
  } catch (e) { console.error(e); toast('Nie udało się odczytać pliku: ' + e.message, 5000); }
}
function renderImport() {
  const { an } = imp;
  const plans = an.sheets.filter(s => s.type === 'plan');
  const sheetRow = s => {
    if (s.type === 'skip') return `<div class="imp-sheet off"><div class="hd"><b>${esc(s.name)}</b><span class="small muted">pominięty – nie rozpoznano układu planu</span></div></div>`;
    if (s.type === 'pillars') return `<div class="imp-sheet ${s.on ? '' : 'off'}"><div class="hd"><label class="row"><input type="checkbox" data-imp-on="${esc(s.name)}" ${s.on ? 'checked' : ''}><b>${esc(s.name)}</b></label><span class="badge s-ok">Opis filarów</span><span class="small muted">${esc(s.info)} → profil klienta</span></div></div>`;
    const b = buildSheet(s, an.pillars);
    return `<div class="imp-sheet ${s.on ? '' : 'off'}"><div class="hd">
      <label class="row"><input type="checkbox" data-imp-on="${esc(s.name)}" ${s.on ? 'checked' : ''}><b>${esc(s.name)}</b></label>
      <select class="select" style="width:auto;padding:4px 8px" data-imp-ch="${esc(s.name)}"><option value="meta" ${s.channel === 'meta' ? 'selected' : ''}>Plan FB + IG</option><option value="li" ${s.channel === 'li' ? 'selected' : ''}>Plan LinkedIn</option></select>
      <span class="grow"></span>
      <div class="stats2"><span>miesiąc: <b>${monthLabel(b.month)}</b>${s.sheetMonth && s.sheetMonth !== b.month ? ` <span title="Nazwa arkusza wskazuje inny miesiąc">(arkusz: ${monthLabel(s.sheetMonth)})</span>` : ''}</span>
      <span><b>${b.posts.length}</b> treści</span><span><b>${b.posts.filter(p => !p.date).length}</b> bez daty</span><span><b>${b.images}</b> grafik</span><span><b>${b.comments}</b> uwag klienta</span>
      ${b.fixes ? `<span style="color:#92400e">poprawiono rok w ${b.fixes} dat.</span>` : ''}${Object.keys(b.weeks).length ? `<span><b>${Object.keys(b.weeks).length}</b> tematów tyg.</span>` : ''}${b.notes ? '<span>+ uwagi operacyjne</span>' : ''}</div></div>
      <details><summary>Dopasowanie kolumn (${s.headers.length})</summary><div class="map">
        ${s.headers.map(h => `<span class="h" title="${esc(h.text)}">${esc(h.text)}</span><span class="arrow muted">→</span><select class="select" data-imp-map="${esc(s.name)}" data-col="${h.c}">${Object.entries(FIELDS).map(([k, l]) => `<option value="${k}" ${s.map[h.c] === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`).join('')}
      </div></details></div>`;
  };
  const total = plans.filter(s => s.on).reduce((n, s) => n + buildSheet(s, an.pillars).posts.length, 0);
  modal(`<div class="modal-h"><h2 style="font-size:18px">Import planu z Excela</h2><div class="small muted" style="margin-top:4px">${esc(an.fileName)}</div></div>
    <div class="modal-b">
      <div class="two">
        <div class="field"><label>Klient</label><select class="select" id="impClient">${state.clients.map(c => `<option value="${c.id}" ${imp.client === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="__new" ${imp.client === '__new' ? 'selected' : ''}>＋ Nowy klient…</option></select></div>
        ${imp.client === '__new' ? `<div class="field"><label>Nazwa nowego klienta</label><input class="input" id="impNewName" value="${esc(imp.newName)}"></div>` : `<div class="field"><label>&nbsp;</label><label class="row small"><input type="checkbox" id="impReplace" ${imp.replace ? 'checked' : ''}> Zastąp dotychczasowe treści klienta w importowanych miesiącach</label></div>`}
      </div>
      ${an.pillars.length ? `<div class="guide" style="margin-bottom:12px"><b>Filary z pliku:</b> ${an.pillars.map(p => esc(p.name)).join(' · ')}</div>` : ''}
      ${an.sheets.map(sheetRow).join('')}
      <div class="guide">Kolumny „Komentarz”, „Korekta opisu”, „Uwagi…” trafiają jako uwagi klienta. Jeśli plik ma kolumnę „Status akceptacji” (plik z eksportu albo pusty szablon), status jest brany z niej. W starszych plikach wpis zaczynający się od „ok” oznacza <b>Zaakceptowany</b>, inna treść oznacza <b>Do poprawy</b>, a brak wpisu oznacza <b>Do akceptacji</b>. Ta sama treść w zakładce FB + IG i w zakładce LinkedIn staje się jedną treścią na obu kanałach. Grafiki wklejone w arkusz są przypinane do wiersza, w którym leżą. Kolory wierszy nie są importowane.</div>
    </div>
    <div class="modal-f"><span class="small muted" style="margin-right:auto">${total} treści do zaimportowania</span><button class="btn" data-act="close-modal">Anuluj</button>
      <button class="btn primary" data-act="do-import" ${imp.busy || !total ? 'disabled' : ''}>${imp.busy ? '<span class="spinner"></span> Importuję…' : 'Importuj'}</button></div>`, true);
}
// uwagi klienta z eksportu: „[Autor] treść”, kolejne uwagi oddzielone pustą linią
function excelComments(t) {
  if (!t || !t.trim()) return [];
  const blocks = /^\[[^\]\n]{1,60}\]/.test(t.trim()) ? t.split(/\n\s*\n(?=\[)/) : [t];
  return blocks.map(b => b.trim()).filter(Boolean).map(b => {
    const m = b.match(/^\[([^\]\n]{1,60})\]\s*([\s\S]*)$/);
    return { id: uid(), role: 'client', author: m ? m[1] : 'Klient (z Excela)', text: m ? m[2] : b, at: Date.now() };
  });
}
const imgSize = src => new Promise(res => { const i = new Image(); i.onload = () => res({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => res({}); i.src = src; });
// link do grafiki z tej aplikacji (/media/<id>) wraca jako grafika, każdy inny zostaje linkiem
async function linkToMedia(u) {
  const m = u.match(/^(https?:\/\/[^/]+)?\/media\/([a-f0-9]{32})$/);
  if (m && (!m[1] || new URL(u).host === location.host)) {
    const src = `/media/${m[2]}`;
    return { id: m[2], type: 'image', src, name: 'grafika', ...(await imgSize(src)) };
  }
  return { id: uid(), type: 'link', url: u, thumb: '', name: linkName(u) };
}
async function doImport() {
  const { an } = imp;
  imp.busy = true; renderImport();
  try {
    let c;
    if (imp.client === '__new') { c = newClient({ name: imp.newName.trim() || 'Nowy klient', color: PILLAR_COLORS[state.clients.length % PILLAR_COLORS.length] }); state.clients.push(c); }
    else c = clientById(imp.client);
    const pillarsOn = an.sheets.some(s => s.type === 'pillars' && s.on) || an.pillars.some(p => !p.goal);
    // filar o tej samej nazwie (z „Filar n:” albo bez) uzupełniamy, nie dublujemy; zwraca nazwę używaną w treściach
    const addPillar = (name, extra = {}) => {
      if (!name) return '';
      const ex = c.pillars.find(p => pkey(p.name) === pkey(name)) || c.pillars.find(p => pillarBase(p.name) === pillarBase(name));
      if (ex) { Object.entries(extra).forEach(([k, v]) => { if (v && !ex[k]) ex[k] = v; }); return ex.name; }
      c.pillars.push({ id: uid(), name, color: PILLAR_COLORS[c.pillars.length % PILLAR_COLORS.length], goal: '', audience: '', desc: '', what: '', examples: '', avoid: '', tips: '', ...extra });
      return name;
    };
    if (pillarsOn) {
      an.pillars.forEach(p => addPillar(p.name, Object.fromEntries(['goal', 'audience', 'desc', 'what', 'examples', 'avoid', 'tips'].map(k => [k, p[k] || '']))));
      Object.entries(an.profile).forEach(([k, v]) => { if (v && !c[k]) c[k] = v; });
    }
    const imported = new Set(), byKey = new Map(), viaUrl = new Set(), imgSheet = new Map(), notesDone = new Set();
    let count = 0, imgs = 0;
    for (const s of an.sheets.filter(s => s.type === 'plan' && s.on)) {
      const b = buildSheet(s, an.pillars), ch = s.channel;
      if (imp.replace && imp.client !== '__new') {
        const months = new Set(b.posts.map(p => p.month).concat(b.month));
        state.posts = state.posts.filter(p => !(p.clientId === c.id && months.has(postMonth(p)) && !imported.has(p)));
      }
      const md = monthDataW(c.id, b.month);
      Object.assign(md.weeks, b.weeks);
      if (b.notes && !md.notes.includes(b.notes)) md.notes = md.notes && (notesDone.has(b.month) || imp.client === '__new' || !imp.replace) ? md.notes + '\n' + b.notes : b.notes;
      notesDone.add(b.month);
      const byRow = new Map();
      for (const [i, x] of b.posts.entries()) {
        const media = [];
        for (const u of x.links) { const m = await linkToMedia(u); if (!media.some(o => (o.src || o.url) === (m.src || m.url))) media.push(m); }
        // ta sama treść z zakładki FB + IG i z zakładki LinkedIn (ID treści albo data + temat) → jedna treść na obu kanałach
        const key = x.pid || (x.date && x.title ? `${x.date}|${pkey(x.title)}` : '');
        const twin = key && byKey.get(key);
        if (twin && !twin[ch]) {
          twin[ch] = true;
          if (ch === 'li') twin.copyLi = x.copyLi; else twin.copyMeta = x.copyMeta;
          ['time', 'brief', 'onGraphic', 'cta', 'hashtags', 'mentions', 'materialBrief', 'toConfirm', 'note'].forEach(k => { if (!twin[k] && x[k]) twin[k] = x[k]; });
          media.forEach(m => { if (!twin.media.some(o => (o.src || o.url) === (m.src || m.url))) twin.media.push(m); });
          if (media.some(m => m.type === 'image')) viaUrl.add(twin);
          byRow.set(x._row, twin); continue;
        }
        const p = newPost({ clientId: c.id, date: x.date, month: x.month, week: x.week, time: x.time, meta: ch === 'meta', li: ch === 'li' || !!x.copyLi,
          format: x.format, pillar: addPillar(x.pillar), title: x.title, brief: x.brief, copyMeta: x.copyMeta, copyLi: x.copyLi, onGraphic: x.onGraphic, cta: x.cta, hashtags: x.hashtags,
          mentions: x.mentions, materialBrief: x.materialBrief, toConfirm: x.toConfirm, note: x.note, approval: x.approval, order: i,
          published: x.published, publishedAt: x.publishedAt, media, comments: excelComments(x.comment) });
        if (media.some(m => m.type === 'image')) viaUrl.add(p);
        state.posts.push(p); imported.add(p); byRow.set(x._row, p); if (key) byKey.set(key, p); count++;
      }
      for (const im of s.images) {
        let target = byRow.get(im.row);
        if (!target) { const rows = [...byRow.keys()].filter(r => r <= im.row && im.row - r <= 2).sort((a, z) => z - a); target = byRow.get(rows[0]); }
        // miniatura z eksportu: grafika jest już w treści z linku albo z drugiej zakładki
        if (!target || viaUrl.has(target) || (imgSheet.has(target) && imgSheet.get(target) !== s.name)) continue;
        imgSheet.set(target, s.name);
        try {
          const img = an.wb.getImage(im.imageId);
          const blob = new Blob([img.buffer], { type: 'image/' + (img.extension === 'jpg' ? 'jpeg' : img.extension) });
          const nm = `${s.name} – wiersz ${im.row}.${img.extension}`;
          target.media.unshift(await postImageToMedia(new File([blob], nm, { type: blob.type }), nm)); imgs++;
        } catch (e) { console.warn(e); }
      }
    }
    save(true); closeModal(); imp = null;
    const firstMonth = [...imported].map(postMonth).sort()[0];
    if (firstMonth) ui.month = firstMonth;
    location.hash = `#/k/${c.id}/plan`; render();
    toast(`Zaimportowano ${count} treści i ${imgs} grafik`, 4000);
  } catch (e) { console.error(e); imp.busy = false; renderImport(); toast('Błąd importu: ' + e.message, 5000); }
}

/* ================= Excel: export ================= */
// pierwsza grafika każdej treści (PNG/JPG z naszego serwera) jako base64 do osadzenia w arkuszu
async function firstImages(posts) {
  const out = new Map();
  await Promise.all(posts.map(async p => {
    const m = p.media.find(x => x.type === 'image' && x.src && !x.src.startsWith('data:image/svg'));
    if (!m) return;
    try {
      const blob = await (await fetch(m.src)).blob();
      const ext = blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpeg' : null;
      if (!ext) return;
      const base64 = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
      out.set(p.id, { base64, ext, w: m.w, h: m.h });
    } catch { /* grafika niedostępna – eksport bez miniatury */ }
  }));
  return out;
}
const xFill = argb => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const xLine = { style: 'thin', color: { argb: 'FFC0C0C0' } };
const xBorder = { top: xLine, left: xLine, bottom: xLine, right: xLine };
const xDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };   // Excel liczy daty w UTC
const dmy = s => s ? s.split('-').reverse().join('.') : '';
// jasny odcień koloru filaru na tło komórki
function xTint(hex, k = .8) {
  const n = parseInt(String(hex || '').replace('#', ''), 16); if (isNaN(n)) return XLS.cream;
  const ch = s => Math.round(((n >> s) & 255) * (1 - k) + 255 * k).toString(16).padStart(2, '0');
  return ('FF' + ch(16) + ch(8) + ch(0)).toUpperCase();
}
const xLines = (v, width) => String(v ?? '').split('\n').reduce((s, l) => s + Math.max(1, Math.ceil(l.length / (width * 1.15))), 0);
function xBand(ws, text, argb, { color = 'FFFFFFFF', bold = true, size = 11, height = 21.75, align = 'left', to = XLS_COLS.length } = {}) {
  const r = ws.addRow([text]); ws.mergeCells(r.number, 1, r.number, to);
  const cell = r.getCell(1); if (argb) cell.fill = xFill(argb);
  cell.font = { name: 'Calibri', size, bold, color: { argb: color } };
  cell.alignment = { horizontal: align, vertical: 'middle', wrapText: true }; r.height = height;
  return r;
}
const X_CENTER = new Set([1, 2, 3, 12, 15, 17]);
function planSheet(wb, c, mk, ch, posts, images, blank) {
  const li = ch === 'li', n = XLS_COLS.length, md = blank ? { weeks: {}, notes: '' } : monthData(c.id, mk);
  const ws = wb.addWorksheet(li ? `LinkedIn – ${monthLabel(mk)}` : monthLabel(mk));
  ws.columns = XLS_COLS.map(([, w]) => ({ width: w }));
  ws.getColumn(n).hidden = true;
  const note = (t, o = {}) => xBand(ws, t, o.fill, { color: XLS.text, bold: false, size: 10, height: 27.75, ...o });
  xBand(ws, `PLAN PUBLIKACJI SOCIAL MEDIA — ${monthLabel(mk).toUpperCase()}`, XLS.dark, { size: 14, height: 31.5, align: 'center' });
  xBand(ws, li ? 'LinkedIn' : 'Facebook + Instagram', XLS.gold, { height: 31.5, align: 'center' });
  note('FILARY KOMUNIKACJI: ' + c.pillars.map((p, i) => `(${i + 1}) ${p.name}`).join('  |  '), { fill: XLS.grey, height: 24, align: 'center' });
  const hr = ws.addRow(XLS_COLS.map(([h]) => h)); hr.height = 30;
  hr.eachCell((cell, i) => {
    cell.fill = xFill(i >= XLS_APP_COL ? XLS.app : XLS.brown); cell.border = xBorder;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } }; cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });
  ws.views = [{ state: 'frozen', ySplit: 4 }];
  const addRow = (vals, color) => {
    const r = ws.addRow(vals);
    for (let i = 1; i <= n; i++) {
      const cell = r.getCell(i); cell.border = xBorder; cell.font = { name: 'Calibri', size: 10 };
      cell.alignment = { horizontal: X_CENTER.has(i) ? 'center' : 'left', vertical: X_CENTER.has(i) ? 'middle' : 'top', wrapText: true };
    }
    if (color) r.getCell(3).fill = xFill(xTint(color));
    r.height = Math.min(409, Math.max(78, 6 + 13 * Math.max(1, ...vals.map((v, i) => typeof v === 'string' ? xLines(v, XLS_COLS[i][1]) : 1))));
    return r;
  };
  const addPost = p => {
    const files = p.media.map(m => { const s = m.orig || m.src; return m.type === 'image' ? (s && !s.startsWith('data:') ? new URL(s, location.origin).href : '') : m.url; }).filter(Boolean);
    const r = addRow([p.date ? xDate(p.date) : (p.week ? XLS_UNDATED : 'REZERWA'), p.format, p.pillar, p.title, p.brief, li ? p.copyLi : p.copyMeta, p.cta, p.mentions, p.hashtags,
      p.materialBrief, files.join('\n'), p.time, p.onGraphic, p.toConfirm, APPROVAL[p.approval]?.label || '',
      p.comments.filter(x => x.role === 'client').map(x => `[${x.author}] ${x.text}`).join('\n\n'),
      p.published ? `Opublikowano ${dmy(p.publishedAt)}`.trim() : 'Oczekuje', p.id], pillarOf(c, p.pillar)?.color);
    if (p.date) r.getCell(1).numFmt = 'dd.mm.yyyy';
    const img = images.get(p.id);
    if (img) {
      img.id ??= wb.addImage({ base64: img.base64, extension: img.ext });
      const h = 110, w = Math.round(Math.min(240, h * (img.w && img.h ? img.w / img.h : 1)));
      r.getCell(11).alignment = { horizontal: 'left', vertical: 'bottom', wrapText: true };   // linki pod miniaturą
      r.height = Math.min(409, Math.max(r.height, h * .75 + 10 + 13 * files.length));
      ws.addImage(img.id, { tl: { col: 10, row: r.number - 1 }, ext: { width: w, height: h } });
    }
  };
  const empty = k => { for (let i = 0; i < k; i++) addRow(Array(n).fill('')); };
  const weeks = weeksOfMonth(mk);
  weeks.forEach((w, i) => {
    xBand(ws, `TYDZIEŃ ${i + 1}:  DATA: ${weekRange(w)}  |  TEMAT: ${md.weeks[w] || ''}`, XLS.gold);
    sortPosts(posts.filter(p => postWeek(p) === w)).forEach(addPost);
    if (blank) empty(3);
  });
  const res = sortPosts(posts.filter(p => !weeks.includes(postWeek(p))));
  if (res.length || blank) { xBand(ws, 'REZERWA  |  posty zapasowe do podmiany', XLS.reserve, { color: XLS.text }); res.forEach(addPost); if (blank) empty(2); }
  xBand(ws, 'LEGENDA', XLS.gold);
  note(`POST — publikacja stała w feedzie  |  KARUZELA — kilka slajdów  |  ROLKA — reel wideo  |  RELACJA — stories (24h)  |  DATA „${XLS_UNDATED}” — dzień do ustalenia  |  DATA „REZERWA” — post zapasowy  |  Kolumny L–Q (fioletowe) — dane z planera: godzina, tekst na grafice, pytania do klienta, status akceptacji, uwagi klienta, publikacja`, { height: 30 });
  xBand(ws, 'STRUKTURA — FILARY KOMUNIKACJI', XLS.gold);
  c.pillars.forEach((p, i) => note(`FILAR ${i + 1} — ${pillarShort(p.name)}${p.goal ? ': ' + p.goal : ''}`, { fill: xTint(p.color), height: 30 }));
  xBand(ws, 'UWAGI OPERACYJNE', XLS.gold);
  md.notes.split('\n').filter(t => t.trim()).forEach(t => note(t));
  if (blank) for (let i = 0; i < 3; i++) note('');
}
function pillarsSheet(wb, c, blank) {
  const ws = wb.addWorksheet('Opis filarów');
  ws.columns = [{ width: 32 }, { width: 131 }];
  const band = (t, argb, o = {}) => xBand(ws, t, argb, { to: 2, ...o });
  const text = (t, argb) => band(t, argb, { color: XLS.text, bold: false, size: 10, height: Math.max(30, 6 + 14 * xLines(t, 160)) });
  const label = t => band(t, null, { color: XLS.text, size: 10 });
  const pair = (l, v, argb) => {
    const r = ws.addRow([l, v]); r.height = Math.max(21.75, 6 + 14 * xLines(v, 131));
    [1, 2].forEach(i => { const cell = r.getCell(i); cell.font = { name: 'Calibri', size: 10, bold: i === 1 }; cell.alignment = { vertical: 'top', wrapText: true }; if (argb) cell.fill = xFill(argb); });
  };
  band(`OPIS FILARÓW - PLAN TREŚCI ${c.name}`, XLS.dark, { size: 14, height: 31.5, align: 'center' });
  band(`Filary, na których opieramy komunikację profilu ${c.name}`, XLS.gold, { height: 24, align: 'center' });
  ws.addRow([]);
  text(c.strategy || '', XLS.cream);
  ws.addRow([]);
  band('PROPORCJE I RYTM', XLS.brown);
  PROFILE_ROWS.forEach(([l, k], i) => pair(l, c[k] || '', i % 2 ? null : XLS.cream));
  const list = c.pillars.length ? c.pillars : blank ? [0, 1, 2].map(i => ({ name: 'Nazwa filaru', color: PILLAR_COLORS[i] })) : [];
  list.forEach((p, i) => {
    ws.addRow([]);
    band(`FILAR ${i + 1}  -  ${pillarShort(p.name)}`, XLS.dark);
    text(p.desc || '', xTint(p.color, .85));
    PILLAR_ROWS.forEach(([l, k]) => pair(l, p[k] || ''));
    PILLAR_BLOCKS.slice(1).forEach(([l, k], j) => { label(l); text(p[k] || '', j % 2 ? XLS.cream : xTint(p.color, .85)); });
  });
}
// blank = pusty szablon w tym samym układzie (filary i ustawienia klienta, bez treści)
async function exportXlsx(c, blank = false) {
  try {
    await loadExcelJS();
    const wb = new ExcelJS.Workbook();
    const cur = ui.month === 'all' ? TODAY.slice(0, 7) : ui.month;
    let months = blank || ui.month !== 'all' ? [cur] : [...new Set(postsOf(c.id).map(postMonth))].sort();
    if (!months.length) months = [cur];
    for (const mk of months) {
      const ps = blank ? [] : postsOf(c.id).filter(p => postMonth(p) === mk);
      const images = await firstImages(ps);
      planSheet(wb, c, mk, 'meta', ps.filter(p => p.meta), images, blank);
      if (blank || c.liName || ps.some(p => p.li)) planSheet(wb, c, mk, 'li', ps.filter(p => p.li), images, blank);
    }
    pillarsSheet(wb, c, blank);
    const buf = await wb.xlsx.writeBuffer();
    const base = c.name.replace(/[^\p{L}\d]+/gu, '_');
    download(blank ? `Szablon_${base}_${cur}.xlsx` : `Plan_${base}_${ui.month === 'all' ? 'wszystkie' : ui.month}.xlsx`, buf, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  } catch (e) { console.error(e); toast('Eksport nie powiódł się: ' + e.message, 5000); }
}
function download(name, data, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ================= events ================= */
document.addEventListener('click', async e => {
  const go = e.target.closest('[data-go]'); if (go && !e.target.closest('[data-act]')) { location.hash = go.dataset.go; return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, id = el.dataset.id;
  const r = route();
  switch (a) {
    case 'expand': el.parentElement.classList.add('open'); break;
    case 'car': { const car = el.closest('.car'); goSlide(car, slideIndex(car.querySelector('.p-media')) + +el.dataset.d); break; }
    case 'lb': openLb(el.closest('[data-pid]')?.dataset.pid, +el.dataset.i || 0); break;
    case 'lb-nav': lb.i = Math.max(0, Math.min(lb.p.media.length - 1, lb.i + +el.dataset.d)); renderLb(); break;
    case 'lb-close': closeLb(); break;
    case 'month': ui.month = el.dataset.d === '0' ? TODAY.slice(0, 7) : shiftMonth(ui.month === 'all' ? TODAY.slice(0, 7) : ui.month, +el.dataset.d); render(); break;
    case 'month-all': ui.month = ui.month === 'all' ? TODAY.slice(0, 7) : 'all'; render(); break;
    case 'ch': ui.ch = el.dataset.v; render(); break;
    case 'full': ui.full = el.dataset.v === '1'; render(); break;
    case 'new-client': openClientModal(); break;
    case 'create-client': {
      const name = $('#ncName').value.trim(); if (!name) { $('#ncName').focus(); return; }
      const c = newClient({ name, color: PILLAR_COLORS[state.clients.length % PILLAR_COLORS.length], igHandle: $('#ncIg').value.trim().replace(/^@/, ''), fbName: name, liName: $('#ncLi').value.trim() || name });
      state.clients.push(c); save(true); closeModal(); location.hash = `#/k/${c.id}/profil`; break;
    }
    case 'close-modal': if (!imp?.busy) { closeModal(); imp = null; } break;
    case 'share': openShareModal(clientById(id)); break;
    case 'copy-link': { const i = $('#shareUrl'); i.select(); try { await navigator.clipboard.writeText(i.value); } catch { document.execCommand('copy'); } toast('Link skopiowany'); break; }
    case 'regen-token': { if (!confirm('Stary link przestanie działać. Kontynuować?')) return; const c = clientById(id); c.token = newToken(); save(true); openShareModal(c); break; }
    case 'del-client': openDeleteClient(id); break;
    case 'del-client-ok': deleteClient(id); break;
    case 'client-avatar': { const c = clientById(r.id); const [f] = await pickFiles('image/*,.svg,.jfif,.webp,.avif', false); setClientAvatar(c, f); break; }
    case 'client-avatar-rm': { const c = clientById(r.id); c.avatar = ''; save(true); render(); break; }
    case 'pl-add': { const c = clientById(r.id); c.pillars.push({ id: uid(), name: `Filar ${c.pillars.length + 1}`, color: PILLAR_COLORS[c.pillars.length % PILLAR_COLORS.length], goal: '', audience: '', desc: '', what: '', examples: '', avoid: '', tips: '' }); save(); render(); break; }
    case 'pl-del': { const c = clientById(r.id); const p = c.pillars[+el.dataset.i]; if (!confirm(`Usunąć filar „${p.name}”? Treści zachowają nazwę filaru.`)) return; c.pillars.splice(+el.dataset.i, 1); save(); render(); break; }
    case 'xlsx': exportXlsx(clientById(id)); break;
    case 'xlsx-blank': exportXlsx(clientById(id), true); break;
    case 'import-xlsx': { const [f] = await pickFiles('.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', false); if (f) startImport(f, el.dataset.client); break; }
    case 'do-import': doImport(); break;
    case 'notif': if ($('#notif')) closeNotif(); else openNotif(); break;
    case 'notif-close': closeNotif(); break;
    case 'notif-open': openPostFromNotif(id); break;
    case 'team': openTeam(); break;
    case 'password': openPassword(); break;
    case 'user-add': addUser(); break;
    case 'user-toggle': toggleUser(+id); break;
    case 'user-reset': resetUser(+id); break;
    case 'password-save': savePassword(); break;
    case 'pub-date': case 'dl': break;
    case 'toggle-pub': {
      e.stopPropagation();
      const p = state.posts.find(x => x.id === id); p.published = !p.published; p.publishedAt = p.published ? TODAY : '';
      save(); render(); toast(p.published ? 'Oznaczono jako opublikowane' : 'Oznaczono jako oczekujące'); break;
    }
    case 'open-post': { const p = state.posts.find(x => x.id === id); if (p) openDrawer(p, false); break; }
    case 'new-post': {
      e.stopPropagation();
      const o = { clientId: el.dataset.client || (r.name === 'client' ? r.id : undefined) };
      if (el.dataset.date) o.date = el.dataset.date;
      if (el.dataset.week) { o.date = ''; o.week = el.dataset.week; o.month = el.dataset.mk; }
      if (el.dataset.reserve) { o.date = ''; o.month = el.dataset.mk; }
      openDrawer(newPost(o), true); break;
    }
    // drawer
    case 'close-drawer': closeDrawer(); break;
    case 'toggle-ch': { const d = drawer.draft, k = el.dataset.v, other = k === 'meta' ? 'li' : 'meta';
      if (d[k] && !d[other]) { toast('Wybierz co najmniej jeden kanał'); return; }
      d[k] = !d[k]; if (!d[drawer.cap]) drawer.cap = d.meta ? 'meta' : 'li'; if (d[k]) drawer.cap = k;
      drawer.dirty = true; renderDrawerKeepScroll(); break; }
    case 'cap': drawer.cap = el.dataset.v; renderDrawerKeepScroll(); break;
    case 'copy-meta-li': { const d = drawer.draft; if (d.copyLi.trim() && !confirm('Zastąpić obecny opis LinkedIn opisem z FB + IG?')) return; d.copyLi = d.copyMeta; drawer.dirty = true; renderDrawerKeepScroll(); break; }
    case 'dmode': { const d = drawer.draft, v = el.dataset.v;
      if (v === 'date') { d.date = d.week ? (d.week.slice(0, 7) === d.month ? d.week : d.month + '-01') : (d.month || TODAY.slice(0, 7)) + '-01'; if (d.month === TODAY.slice(0, 7) && !d.week) d.date = TODAY; d.week = ''; }
      else { if (d.date) d.month = d.date.slice(0, 7); d.week = v === 'week' ? (d.date ? mondayOf(d.date) : weeksOfMonth(d.month)[0]) : ''; d.date = ''; }
      drawer.dirty = true; renderDrawerKeepScroll(); break; }
    case 'pv': drawer.pv = el.dataset.v; refreshPreview(); break;
    case 'add-tags': { const d = drawer.draft, c = clientById(d.clientId); const have = new Set(d.hashtags.split(/\s+/)); const add = c.hashtags.split(/\s+/).filter(t => t && !have.has(t));
      d.hashtags = (d.hashtags.trim() + ' ' + add.join(' ')).trim(); drawer.dirty = true; renderDrawerKeepScroll(); break; }
    case 'upload': addMedia(await pickFiles('image/*,.svg,.jfif,.webp,.avif', true)); break;
    case 'add-link': { const v = $('#linkIn').value.trim(); if (!/^https?:\/\//i.test(v)) { toast('Wklej pełny link zaczynający się od https://'); return; }
      drawer.draft.media.push({ id: uid(), type: 'link', url: v, thumb: '', name: linkName(v) }); drawer.dirty = true; renderDrawerKeepScroll(); break; }
    case 'm-del': drawer.draft.media.splice(+el.dataset.i, 1); drawer.dirty = true; renderDrawerKeepScroll(); break;
    case 'm-left': { const m = drawer.draft.media, i = +el.dataset.i; [m[i - 1], m[i]] = [m[i], m[i - 1]]; drawer.dirty = true; renderDrawerKeepScroll(); break; }
    case 'add-comment': {
      const t = $('#cmIn').value.trim(); if (!t) return;
      const live = state.posts.find(x => x.id === drawer.draft.id);
      if (!live) { toast('Najpierw zapisz treść, potem dodaj komentarz.'); return; }
      el.disabled = true;
      try {
        await flush();
        const cm = await api('POST', `/api/posts/${live.id}/comments`, { text: t });
        drawer.draft.comments.push(cm); live.comments.push(structuredClone(cm));
        renderDrawerKeepScroll();
      } catch (err) { toast(err.message, 5000); el.disabled = false; }
      break;
    }
    case 'save-post': { commitDraft(); const isNew = drawer.isNew; drawer = null; $('#layer').innerHTML = ''; render(); toast(isNew ? 'Dodano treść' : 'Zapisano zmiany'); break; }
    case 'del-post': if (!confirm('Usunąć tę treść?')) return; state.posts = state.posts.filter(p => p.id !== drawer.draft.id); save(true); drawer = null; $('#layer').innerHTML = ''; render(); toast('Usunięto'); break;
    case 'dup-post': { if (drawer.dirty) commitDraft(); const copy = { ...structuredClone(drawer.draft), id: uid(), title: drawer.draft.title + ' (kopia)', comments: [], approval: 'draft', published: false, publishedAt: '', unread: false };
      openDrawer(copy, true); drawer.dirty = true; toast('Utworzono kopię – ustaw termin i zapisz'); break; }
    // portal
    case 'pf': ui.portalFilter = el.dataset.v; render(); break;
    case 'pview': ui.portalView = el.dataset.v; render(); break;
    case 'portal-jump': ui.portalView = 'list'; ui.portalFilter = 'all'; render(); setTimeout(() => $(`#post-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); break;
    case 'ppv': { const p = state.posts.find(x => x.id === id), c = clientById(p.clientId);
      $(`[data-pv="${id}"]`).innerHTML = previewFor(p, c, el.dataset.v);
      $$('button', el.parentElement).forEach(b => b.classList.toggle('on', b === el)); break; }
    case 'c-accept': clientAction(id, 'accept', el); break;
    case 'c-changes': clientAction(id, 'changes', el); break;
    case 'c-comment': clientAction(id, 'comment', el); break;
  }
});

async function copyText(text) {
  if (!text.trim()) { toast('Pole jest puste'); return false; }
  try { await navigator.clipboard.writeText(text); }
  catch { const ta = document.createElement('textarea'); ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  return true;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]'); if (!b || !drawer) return;
  e.preventDefault();
  const f = b.dataset.copy, d = drawer.draft;
  if (await copyText(f === 'full' ? caption(d, drawer.cap) : String(d[f] || ''))) {
    toast(f === 'full' ? 'Skopiowano opis z CTA i hashtagami' : 'Skopiowano');
    b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 1200);
  }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.f && drawer) {
    const d = drawer.draft, k = t.dataset.f;
    d[k] = k === 'published' ? t.value === '1' : t.value;
    drawer.dirty = true;
    if (k === 'date' && t.value) d.month = t.value.slice(0, 7);
    if (k === 'month' && t.value && d.week && !weeksOfMonth(t.value).includes(d.week)) d.week = weeksOfMonth(t.value)[0];
    if (['published', 'publishedAt', 'clientId', 'approval', 'pillar', 'month'].includes(k)) { if (k === 'published' && d.published && !d.publishedAt) d.publishedAt = TODAY; renderDrawerKeepScroll(); }
    else refreshPreview();
    if (k === 'copyMeta' || k === 'copyLi') { const tab = $(`.captabs [data-v="${k === 'copyLi' ? 'li' : 'meta'}"] .dot`); if (tab && t.value.trim()) tab.remove(); }
    return;
  }
  if (t.dataset.cfield) { const c = clientById(route().id); c[t.dataset.cfield] = t.value; save();
    if (['color', 'name', 'brand'].includes(t.dataset.cfield)) rerenderKeepFocus(t, `[data-cfield="${t.dataset.cfield}"]`);
    return; }
  if (t.dataset.pfield) { const c = clientById(route().id); const [i, k] = t.dataset.pfield.split('.'); const pl = c.pillars[+i];
    if (k === 'name') { const old = pl.name; state.posts.forEach(p => { if (p.clientId === c.id && p.pillar === old) p.pillar = t.value; }); }
    pl[k] = t.value; save();
    if (k === 'color') rerenderKeepFocus(t, `[data-pfield="${t.dataset.pfield}"]`);
    return; }
  if (t.dataset.week) { const md = monthDataW(route().id, t.dataset.mk); if (t.value.trim()) md.weeks[t.dataset.week] = t.value; else delete md.weeks[t.dataset.week]; save(); return; }
  if (t.dataset.notes) { monthDataW(route().id, t.dataset.notes).notes = t.value; save(); return; }
  if (t.dataset.bind === 'q') { ui.q = t.value; rerenderKeepFocus(t, '[data-bind="q"]', 250); return; }
  if (t.dataset.actInput === 'reviewer') setReviewer(t.value);
  if (t.id === 'impNewName' && imp) imp.newName = t.value;
});
function rerenderKeepFocus(t, sel, ms = 600) {
  clearTimeout(t._r);
  t._r = setTimeout(() => { const pos = t.selectionStart; render(); const n = $(sel); n?.focus(); try { n?.setSelectionRange(pos, pos); } catch {} }, ms);
}
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.bind === 'st') { ui.st = t.value; render(); return; }
  if (t.dataset.pubd) {
    const p = state.posts.find(x => x.id === t.dataset.pubd);
    if (p && t.value) { p.publishedAt = t.value; save(); render(); toast(`Data publikacji: ${fmtShort(t.value)}`); }
    return;
  }
  if (!imp) return;
  if (t.id === 'impClient') { imp.client = t.value; renderImport(); }
  else if (t.id === 'impReplace') imp.replace = t.checked;
  else if (t.dataset.impOn) { imp.an.sheets.find(s => s.name === t.dataset.impOn).on = t.checked; renderImport(); }
  else if (t.dataset.impCh) { const s = imp.an.sheets.find(s => s.name === t.dataset.impCh); s.channel = t.value; s.headers.forEach(h => { s.map[h.c] = guessField(h.text, s.layout, s.channel); }); renderImport(); }
  else if (t.dataset.impMap) { const s = imp.an.sheets.find(s => s.name === t.dataset.impMap); s.map[t.dataset.col] = t.value;
    const open = $$('.imp-sheet details').map(d => d.open); renderImport(); $$('.imp-sheet details').forEach((d, i) => { d.open = open[i]; }); }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#notif')) { closeNotif(); return; }
  if (lb) {
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { lb.i = Math.max(0, Math.min(lb.p.media.length - 1, lb.i + (e.key === 'ArrowLeft' ? -1 : 1))); renderLb(); }
    return;
  }
  if (e.key === 'Escape') { if (modalOpen) { if (!imp?.busy) { closeModal(); imp = null; } } else if (drawer) closeDrawer(); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && drawer) $('[data-act="save-post"]')?.click();
  if (e.key === 'Enter' && modalOpen && e.target.id?.startsWith('nc')) $('[data-act="create-client"]')?.click();
});
document.addEventListener('paste', e => {
  if (!drawer) return;
  const files = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
  if (files.length) { e.preventDefault(); addMedia(files); toast('Wklejono obraz'); }
});

// drag & drop: calendar re-scheduling, media drop zone, excel drop
let dragId = null;
document.addEventListener('dragstart', e => { const c = e.target.closest?.('.chip[draggable=true]'); if (c) { dragId = c.dataset.id; e.dataTransfer.effectAllowed = 'move'; } });
document.addEventListener('dragover', e => {
  const day = e.target.closest?.('.cal .d'); const drop = e.target.closest?.('#drop');
  if ((day && dragId) || e.dataTransfer?.types?.includes('Files')) e.preventDefault();
  $$('.cal .d.over').forEach(x => x !== day && x.classList.remove('over')); if (day && dragId) day.classList.add('over');
  $('#drop')?.classList.toggle('over', !!drop);
  $('.avatar-drop')?.classList.toggle('over', !!e.target.closest?.('[data-avatar-drop]') && e.dataTransfer?.types?.includes('Files'));
});
document.addEventListener('drop', e => {
  const day = e.target.closest?.('.cal .d');
  if (day && dragId) { e.preventDefault(); const p = state.posts.find(x => x.id === dragId);
    if (p && p.date !== day.dataset.date) { p.date = day.dataset.date; p.month = p.date.slice(0, 7); p.week = ''; save(); toast(`Zaplanowano na ${fmtShort(p.date)}`); } dragId = null; render(); return; }
  const files = [...(e.dataTransfer?.files || [])];
  if (!files.length) return;
  e.preventDefault(); $('#drop')?.classList.remove('over');
  $$('.avatar-drop.over').forEach(x => x.classList.remove('over'));
  const xl = files.find(f => /\.xlsx$/i.test(f.name));
  if (xl && !drawer) { const r = route(); startImport(xl, r.name === 'client' ? r.id : undefined); return; }
  if (drawer) { addMedia(files); return; }
  // plik upuszczony w profilu klienta = nowe logo
  const r = route();
  if (r.name === 'client' && r.tab === 'profil') setClientAvatar(clientById(r.id), files[0]);
});
document.addEventListener('dragend', () => { dragId = null; $$('.cal .d.over').forEach(x => x.classList.remove('over')); });

// zmiany zespołu i decyzje klientów: odświeżamy po powrocie do karty i co minutę
const quietReload = () => reload().catch(() => {});
window.addEventListener('focus', quietReload);
setInterval(() => { if (document.visibilityState === 'visible') quietReload(); }, 60000);

/* ================= powiadomienia (dzwonek) ================= */
const NOTIF_KIND = { accept: ['✓', 'Akceptacja'], changes: ['✎', 'Prośba o zmiany'], comment: ['💬', 'Komentarz'] };
function fmtAgo(ts) {
  const min = Math.round((Date.now() - ts) / 60000);
  if (min < 1) return 'przed chwilą';
  if (min < 60) return `${min} min temu`;
  if (min < 24 * 60) return `${Math.round(min / 60)} godz. temu`;
  return fmtTs(ts);
}
function updateBell() {
  const b = $('.bell'); if (!b) return;
  b.innerHTML = ICON.bell + (notifs.unread ? `<span class="dot">${notifs.unread > 99 ? '99+' : notifs.unread}</span>` : '');
}
let notifPrevSeen = 0;
async function openNotif() {
  notifPrevSeen = notifs.seenAt;  // to, co przyszło od ostatniego przeglądania, zostaje wyróżnione
  renderNotif();
  try { notifs = await api('POST', '/api/notifications/seen'); updateBell(); } catch { /* lista i tak jest widoczna */ }
}
function closeNotif() { $('#notif')?.remove(); }
function renderNotif() {
  let el = $('#notif');
  if (!el) { el = document.createElement('div'); el.id = 'notif'; document.body.appendChild(el); }
  const items = notifs.items.map(n => {
    const p = state.posts.find(x => x.id === n.postId), c = clientById(n.clientId);
    const [ic, label] = NOTIF_KIND[n.kind] || ['•', n.kind];
    return `<div class="notif-it ${n.at > notifPrevSeen ? 'new' : ''}" data-act="notif-open" data-id="${esc(n.postId)}">
      <span class="ic ${esc(n.kind)}">${ic}</span>
      <div class="tx"><b>${label}</b> · ${esc(c?.name || 'klient')}<br>${esc(n.author)}${p ? ` – „${esc(p.title || 'Bez tematu')}”` : ''}
        ${n.text ? `<q>${esc(n.text)}</q>` : ''}<div class="when">${fmtAgo(n.at)}</div></div></div>`;
  }).join('');
  el.innerHTML = `<div class="notif-overlay" data-act="notif-close"></div>
    <div class="notif" role="dialog" aria-label="Powiadomienia"><div class="notif-h"><h3>Powiadomienia od klientów</h3><span class="grow"></span><button class="btn ghost icon" data-act="notif-close" title="Zamknij">✕</button></div>
    <div class="notif-b">${items || '<div class="empty small">Na razie cisza. Tu pojawią się akceptacje, prośby o zmiany i komentarze klientów.</div>'}</div></div>`;
}
function openPostFromNotif(postId) {
  closeNotif();
  const p = state.posts.find(x => x.id === postId);
  if (!p) { toast('Tej treści już nie ma w planie.'); return; }
  ui.month = postMonth(p);
  const target = `#/k/${p.clientId}/plan`;
  if (location.hash !== target) location.hash = target; else render();
  setTimeout(() => openDrawer(p, false), 60);
}
async function pollNotifs() {
  if (PORTAL_TOKEN || !me) return;
  try {
    const prevTop = notifs.items[0]?.id ?? 0;
    notifs = await api('GET', '/api/notifications');
    updateBell();
    const fresh = notifs.items.filter(n => n.id > prevTop);
    if (prevTop && fresh.length) {
      const n = fresh[0], c = clientById(n.clientId);
      toast(`🔔 ${NOTIF_KIND[n.kind]?.[1] || 'Nowe zdarzenie'} – ${c?.name || 'klient'} (${n.author})${fresh.length > 1 ? ` i ${fresh.length - 1} więcej` : ''}`, 5000);
      quietReload();
    }
    if ($('#notif')) renderNotif();
  } catch { /* spróbujemy przy następnym sprawdzeniu */ }
}
setInterval(() => { if (document.visibilityState === 'visible') pollNotifs(); }, 30000);

/* ================= zespół ================= */
async function openTeam() {
  let users;
  try { users = await api('GET', '/api/users'); } catch (e) { return toast(e.message, 5000); }
  const kl = id => clientById(id)?.name || 'usunięty klient';
  const kont = id => users.filter(u => u.role === 'client' && u.clientId === id).length;
  const klienci = state.clients.map(c => `<div class="team-row">${avatar(c, 30)}
        <div class="grow" style="min-width:0"><div style="font-weight:600">${esc(c.name)}</div><div class="small muted">${postsOf(c.id).length} treści${kont(c.id) ? ` · kont klienta: ${kont(c.id)}` : ''}</div></div>
        <a class="btn sm" href="#/k/${esc(c.id)}/plan" data-act="close-modal">Otwórz</a><button class="btn sm bad" data-act="del-client" data-id="${esc(c.id)}">Usuń</button></div>`).join('');
  modal(`<div class="modal-h"><h2 style="font-size:18px">Zespół, konta klientów i klienci</h2><div class="small muted" style="margin-top:4px">Konta osób z agencji oraz konta klientów. Konto klienta loguje się w tym panelu i widzi tylko swoją firmę: plan, kalendarz, profil i Grafiki – bez notatek wewnętrznych, linków zespołu i asystenta AI. Klient może też korzystać z samego linku do planu, bez konta.</div></div>
    <div class="modal-b">
      <div class="team">${users.map(u => `<div class="team-row ${u.active ? '' : 'off'}">
        <span class="av" style="width:30px;height:30px;font-size:12px;background:${u.active ? '#4f46e5' : '#9ca3af'}">${esc(initials(u.name))}</span>
        <div class="grow" style="min-width:0"><div style="font-weight:600">${esc(u.name)} ${u.role === 'admin' ? '<span class="badge s-pub">admin</span>' : ''}${u.role === 'client' ? `<span class="badge s-pending">klient: ${esc(kl(u.clientId))}</span>` : ''} ${u.active ? '' : '<span class="badge s-draft">wyłączone</span>'}</div><div class="small muted">${esc(u.email)}</div></div>
        ${u.id === me.id ? '<span class="small muted">to Ty</span>' : `<button class="btn sm" data-act="user-reset" data-id="${u.id}">Nowe hasło</button>
          <button class="btn sm ${u.active ? 'bad' : ''}" data-act="user-toggle" data-id="${u.id}">${u.active ? 'Wyłącz' : 'Włącz'}</button>`}</div>`).join('')}</div>
      <div class="sec" style="margin-top:18px">Dodaj osobę</div>
      <div class="two"><div class="field"><label>Imię i nazwisko</label><input class="input" id="nuName"></div><div class="field"><label>E-mail</label><input class="input" id="nuEmail" type="email"></div></div>
      <div class="two"><div class="field"><label>Hasło startowe <span class="hint">min. 8 znaków – przekaż je tej osobie</span></label><input class="input" id="nuPass" value="${esc(randomPassword())}"></div>
        <div class="field"><label>Rola</label><select class="select" id="nuRole"><option value="member">Członek zespołu</option><option value="admin">Administrator (zarządza zespołem)</option><option value="client">Konto klienta (widzi tylko swoją firmę)</option></select></div></div>
      <div class="field" id="nuClientF" style="display:none"><label>Klient <span class="hint">· to konto zobaczy tylko tego klienta</span></label><select class="select" id="nuClient">${state.clients.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></div>
    </div>
      <div class="sec" style="margin-top:22px">Klienci <span class="small muted" style="font-weight:400">· usunięcie klienta może wykonać tylko administrator</span></div>
      <div class="team">${klienci || '<div class="small muted">Brak klientów</div>'}</div>
    </div>
    <div class="modal-f"><button class="btn" data-act="close-modal">Zamknij</button><button class="btn primary" data-act="user-add">Dodaj osobę</button></div>`);
}

/* ================= usuwanie klienta (tylko administrator) ================= */
function openDeleteClient(id) {
  const c = clientById(id); if (!c) return;
  const n = postsOf(id).length, mies = Object.keys(state.months).filter(k => k.startsWith(id + '|')).length;
  modal(`<div class="modal-h"><h2 style="font-size:18px">Usuń klienta „${esc(c.name)}”</h2></div>
    <div class="modal-b">
      <p style="margin-top:0">Na stałe zostaną usunięte:</p>
      <ul class="small" style="margin:0 0 12px;padding-left:18px;line-height:1.7"><li><b>${n} treści</b> razem z komentarzami i akceptacjami</li><li>plany miesięcy (${mies}) i uwagi do planu</li>
        <li>powiadomienia od tego klienta</li><li>projekty w module Grafiki z systemu klienta</li><li>link dla klienta przestanie działać, a konta klienta tej firmy zostaną wyłączone</li></ul>
      <p class="small" style="color:var(--bad)"><b>Tej operacji nie można cofnąć.</b> Wgrane pliki (zdjęcia, PDF) zostają w bazie.</p>
      <button class="btn sm" data-act="xlsx" data-id="${esc(c.id)}">⤓ Najpierw pobierz plan (Excel)</button>
      <div class="field" style="margin-top:14px"><label>Wpisz nazwę klienta, aby potwierdzić</label><input class="input" id="dcName" autocomplete="off" placeholder="${esc(c.name)}"></div>
    </div>
    <div class="modal-f"><button class="btn" data-act="close-modal">Anuluj</button><button class="btn bad" id="dcOk" data-act="del-client-ok" data-id="${esc(c.id)}" disabled>Usuń klienta na stałe</button></div>`);
  setTimeout(() => $('#dcName')?.focus(), 30);
}
document.addEventListener('input', e => {
  if (e.target.id !== 'dcName') return;
  const b = $('#dcOk'), c = b && clientById(b.dataset.id);
  if (c) b.disabled = e.target.value.trim() !== c.name.trim();
});
async function deleteClient(id) {
  const c = clientById(id), b = $('#dcOk');
  if (!c || !b || b.disabled || $('#dcName')?.value.trim() !== c.name.trim()) return;
  b.disabled = true; b.textContent = 'Usuwam…';
  try {
    await flush();
    const r = await api('DELETE', `/api/clients/${encodeURIComponent(id)}`);
    state.posts = state.posts.filter(p => p.clientId !== id);
    state.clients = state.clients.filter(x => x.id !== id);
    Object.keys(state.months).forEach(k => { if (k.startsWith(id + '|')) delete state.months[k]; });
    if (studio.designs) studio.designs = studio.designs.filter(d => d.brand !== 'k-' + id);
    snapshotAll(); closeModal();
    if (location.hash === '#/' || location.hash === '') render(); else location.hash = '#/';
    toast(`Usunięto klienta „${c.name}” (${r.posts} treści${r.designs ? `, grafik: ${r.designs}` : ''}${r.accounts ? `, wyłączone konta klienta: ${r.accounts}` : ''}).`, 6000);
  } catch (e) {
    toast(e.message, 6000);
    b.disabled = false; b.textContent = 'Usuń klienta na stałe';
  }
}
function randomPassword() {
  const a = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), b => a[b % a.length]).join('');
}
async function addUser() {
  const body = { name: $('#nuName').value.trim(), email: $('#nuEmail').value.trim(), password: $('#nuPass').value, role: $('#nuRole').value };
  if (body.role === 'client') body.clientId = $('#nuClient').value;
  if (!body.email) { $('#nuEmail').focus(); return; }
  try { await api('POST', '/api/users', body); toast(`Dodano ${body.name || body.email}. Przekaż tej osobie adres ${location.host}, e-mail i hasło startowe.`, 6000); openTeam(); }
  catch (e) { toast(e.message, 5000); }
}
async function toggleUser(id) {
  const row = await api('GET', '/api/users').then(us => us.find(u => u.id === id));
  if (!row) return;
  if (row.active && !confirm(`Wyłączyć konto ${row.name}? Ta osoba nie zaloguje się, dopóki go nie włączysz.`)) return;
  try { await api('PATCH', `/api/users/${id}`, { active: !row.active }); openTeam(); } catch (e) { toast(e.message, 5000); }
}
async function resetUser(id) {
  const pass = randomPassword();
  if (!confirm('Ustawić tej osobie nowe hasło? Stare przestanie działać.')) return;
  try { await api('PATCH', `/api/users/${id}`, { password: pass }); prompt('Nowe hasło – skopiuj i przekaż tej osobie:', pass); } catch (e) { toast(e.message, 5000); }
}
function openPassword() {
  modal(`<div class="modal-h"><h2 style="font-size:18px">Zmień hasło</h2></div>
    <div class="modal-b"><div class="field"><label>Obecne hasło</label><input class="input" id="pwOld" type="password" autocomplete="current-password"></div>
      <div class="field"><label>Nowe hasło <span class="hint">min. 8 znaków</span></label><input class="input" id="pwNew" type="password" autocomplete="new-password"></div></div>
    <div class="modal-f"><button class="btn" data-act="close-modal">Anuluj</button><button class="btn primary" data-act="password-save">Zapisz</button></div>`);
}
async function savePassword() {
  try { await api('POST', '/api/me/password', { current: $('#pwOld').value, new: $('#pwNew').value }); closeModal(); toast('Hasło zmienione'); }
  catch (e) { toast(e.message, 5000); }
}

/* ================= boot ================= */
(async () => {
  try {
    if (PORTAL_TOKEN) ui.month = TODAY.slice(0, 7);
    await reload(true);
  } catch (e) {
    $('#app').innerHTML = `<div class="portal"><div class="card"><div class="empty"><b>${PORTAL_TOKEN ? 'Nie udało się otworzyć planu' : 'Nie udało się wczytać danych'}</b>${esc(e.message)}</div></div></div>`;
  }
})();
// rola „Konto klienta” w oknie Zespół: wybór klienta, którego to konto zobaczy
document.addEventListener('change', e => { if (e.target.id === 'nuRole') $('#nuClientF').style.display = e.target.value === 'client' ? '' : 'none'; });
