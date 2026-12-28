const $ = (id) => document.getElementById(id);
const QUOTES = ['Future you is watching. Make them proud.', 'Discipline is choosing what you want most over what you want now.', 'You are one focused session away from where you want to be.', 'Somebody out there is studying right now. Stay in the race.', 'It will be worth it. Keep going.', 'Small steps, every day. Do not stop now.'];
const params = new URLSearchParams(location.search);
let target = ''; let host = '';
try { const u = new URL(params.get('u') || ''); if (/^https?:$/.test(u.protocol)) { target = u.href; host = u.hostname.replace(/^www\./, ''); } } catch (e) {}
if (host) $('site').textContent = host + ' is blocked during your focus session.';
let end = 0; let qi = Math.floor(Math.random() * QUOTES.length);
const showQuote = () => { $('quote').textContent = '"' + QUOTES[qi % QUOTES.length] + '"'; qi++; };
showQuote(); setInterval(showQuote, 9000);

async function init() {
  const { settings, session } = await chrome.storage.local.get({ settings: {}, session: null });
  if (settings.goal) $('goal').textContent = settings.goal;
  if (settings.comp && settings.date) {
    const days = Math.ceil((new Date(settings.date + 'T00:00:00') - new Date()) / 86400000);
    $('compcard').hidden = false; $('compk').textContent = settings.comp.toUpperCase();
    $('compv').textContent = days > 1 ? days + ' days to go' : days === 1 ? 'Tomorrow!' : days === 0 ? 'Today. Give it everything.' : 'Passed. Keep growing.';
  } else if (settings.comp) { $('compcard').hidden = false; $('compk').textContent = 'COMPETITION'; $('compv').textContent = settings.comp; }
  end = session ? session.end : 0;
  tick(); setInterval(tick, 1000);
}
function tick() {
  const s = Math.max(0, Math.round((end - Date.now()) / 1000));
  if (end && s > 0) { $('time').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); return; }
  $('title').textContent = 'Session complete!'; $('time').textContent = '00:00'; $('cap').textContent = 'You did it. Nice work.';
  $('back').textContent = target ? 'Continue to ' + host : 'Close this tab';
  $('leave').hidden = true; $('end').hidden = true; $('back').onclick = goBack;
}
function goBack() { if (target && (!end || end <= Date.now())) location.href = target; else window.close(); }
$('back').onclick = () => { if (history.length > 1) history.go(-2); else window.close(); };
$('leave').onclick = () => {
  $('leave').hidden = true; $('end').hidden = false; $('end').disabled = true;
  let n = 15; const t = setInterval(() => { n--; $('end').textContent = 'Wait ' + n + 's...'; if (n <= 0) { clearInterval(t); $('end').disabled = false; $('end').textContent = 'End my focus session'; } }, 1000);
  $('end').textContent = 'Wait 15s...';
};
$('end').onclick = async () => { await chrome.runtime.sendMessage({ source: 'blocked', type: 'FOCUS_STOP' }); end = 0; if (target) location.href = target; else window.close(); };
init();
