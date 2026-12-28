const RULE_BASE = 1000;
const store = chrome.storage.local;

const esc = (d) => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const clean = (d) => /^[a-z0-9.-]+$/.test(d);

async function applyRules(sites) {
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  const base = chrome.runtime.getURL('blocked.html');
  const add = sites.filter(clean).map((d, i) => ({
    id: RULE_BASE + i,
    priority: 1,
    action: { type: 'redirect', redirect: { regexSubstitution: base + '?u=\\0' } },
    condition: { regexFilter: '^https?://([^/]*\\.)?' + esc(d) + '(/.*)?$', resourceTypes: ['main_frame'] },
  }));
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: old.map((r) => r.id), addRules: add });
}

async function clearRules() {
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  if (old.length) await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: old.map((r) => r.id) });
}

async function startSession(minutes) {
  const { settings } = await store.get({ settings: { sites: [] } });
  const sites = settings.sites || [];
  if (!sites.length) return { ok: false, error: 'no-sites' };
  const mins = Math.max(1, Math.min(600, Number(minutes) || 25));
  const end = Date.now() + mins * 60000;
  await store.set({ session: { end, minutes: mins } });
  await applyRules(sites);
  chrome.alarms.create('focus-end', { when: end });
  return { ok: true, end };
}

async function stopSession() {
  await store.set({ session: null });
  await chrome.alarms.clear('focus-end');
  await clearRules();
  return { ok: true };
}

async function restore() {
  const { session, settings } = await store.get({ session: null, settings: { sites: [] } });
  if (!session) return clearRules();
  if (session.end <= Date.now()) return stopSession();
  await applyRules(settings.sites || []);
  chrome.alarms.create('focus-end', { when: session.end });
}

chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'focus-end') stopSession(); });
chrome.runtime.onStartup.addListener(restore);
chrome.runtime.onInstalled.addListener(restore);

chrome.runtime.onMessage.addListener((msg, _sender, send) => {
  if (!msg || (msg.source !== 'orbitdesk' && msg.source !== 'popup' && msg.source !== 'blocked')) return;
  if (msg.type === 'FOCUS_START') startSession(msg.minutes).then(send);
  else if (msg.type === 'FOCUS_STOP') stopSession().then(send);
  else if (msg.type === 'APPLY') restore().then(() => send({ ok: true }));
  else return;
  return true;
});
