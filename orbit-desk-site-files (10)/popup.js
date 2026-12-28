const PRESETS = ['instagram.com','youtube.com','tiktok.com','facebook.com','x.com','twitter.com','reddit.com','snapchat.com','netflix.com','twitch.tv','discord.com','web.whatsapp.com','pinterest.com','hotstar.com','primevideo.com'];
const $ = (id) => document.getElementById(id);
let sites = new Set();
const say = (t, err) => { $('msg').textContent = t; $('msg').className = 'msg' + (err ? ' err' : ''); };
const norm = (v) => v.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];

function drawChips() {
  const all = [...new Set([...PRESETS, ...sites])];
  $('chips').innerHTML = '';
  all.forEach((d) => {
    const b = document.createElement('button');
    b.className = 'chip' + (sites.has(d) ? ' on' : '');
    b.textContent = d;
    b.onclick = () => { sites.has(d) ? sites.delete(d) : sites.add(d); drawChips(); };
    $('chips').appendChild(b);
  });
}
async function load() {
  const { settings, session } = await chrome.storage.local.get({ settings: { goal: '', comp: '', date: '', sites: [] }, session: null });
  $('goal').value = settings.goal || ''; $('comp').value = settings.comp || ''; $('date').value = settings.date || '';
  sites = new Set(settings.sites || []); drawChips();
  const live = session && session.end > Date.now();
  $('live').hidden = !live; $('setup').hidden = !!live;
  if (live) tick(session.end);
}
function tick(end) {
  const run = () => {
    const s = Math.max(0, Math.round((end - Date.now()) / 1000));
    $('left').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
    if (s <= 0) load();
  };
  run(); setInterval(run, 1000);
}
async function save() {
  const list = [...sites].filter((d) => /^[a-z0-9.-]+$/.test(d));
  const origins = list.map((d) => `*://*.${d}/*`);
  if (origins.length) {
    const ok = await chrome.permissions.request({ origins });
    if (!ok) { say('Permission was not granted, so those sites cannot be blocked.', true); return false; }
  }
  await chrome.storage.local.set({ settings: { goal: $('goal').value.trim(), comp: $('comp').value.trim(), date: $('date').value, sites: list } });
  say('Saved.'); return true;
}
$('add').onclick = () => { const d = norm($('custom').value); if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) { sites.add(d); $('custom').value = ''; drawChips(); } else say('Enter a site like example.com', true); };
$('save').onclick = save;
$('start').onclick = async () => {
  if (!sites.size) return say('Choose at least one site to block first.', true);
  if (!(await save())) return;
  const r = await chrome.runtime.sendMessage({ source: 'popup', type: 'FOCUS_START', minutes: $('mins').value });
  if (r && r.ok) load(); else say('Could not start. Check your settings.', true);
};
$('end').onclick = async () => { if (confirm('End your focus session early? Your sites will unlock.')) { await chrome.runtime.sendMessage({ source: 'popup', type: 'FOCUS_STOP' }); load(); } };
load();
