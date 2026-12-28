// Lets the Orbit Desk page tell the extension when a focus session starts or stops.
window.addEventListener('message', (e) => {
  if (e.source !== window || !e.data || e.data.source !== 'orbitdesk') return;
  if (e.data.type === 'PING') {
    window.postMessage({ source: 'orbitdesk-extension', type: 'READY' }, window.location.origin);
    return;
  }
  if (e.data.type === 'FOCUS_START' || e.data.type === 'FOCUS_STOP') {
    chrome.runtime.sendMessage({ source: 'orbitdesk', type: e.data.type, minutes: e.data.minutes });
  }
});
window.postMessage({ source: 'orbitdesk-extension', type: 'READY' }, window.location.origin);
