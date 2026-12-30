// Shared by every page of the site.
// Leto's Tailscale address. Change it here if he moves to another computer (and in the security line at the top of login.html and console.html).
const LETO = 'https://desktop-gkrahuw.tail86a90.ts.net';
const API = /(^|\.)ewoks-emporium\.com$/.test(location.hostname) ? LETO : ''; // on Leto's own computer he answers directly

// Who is logged in on this browser. Without "stay logged in" it is forgotten when the tab closes.
const session = {
  get() { try { return sessionStorage.getItem('leto-login') ?? localStorage.getItem('leto-login'); } catch { return null; } },
  set(token, stay = true) {
    try {
      sessionStorage.removeItem('leto-login'); localStorage.removeItem('leto-login');
      if (token) (stay ? localStorage : sessionStorage).setItem('leto-login', token);
      return true;
    } catch { return false; }
  },
};
// Go in without an account. The same pass is used every time, so its messages don't start over.
async function enterAsGuest() {
  let pass = null; try { pass = localStorage.getItem('leto-guest'); } catch { /* storage is off */ }
  if (pass) { session.set(pass); const { ok, status, data } = await ask('me'); if (ok && data.guest) return ''; session.set(null); if (!ok) return data.error; }
  const { ok, data } = await ask('guest', {}); if (!ok) return data.error;
  try { localStorage.setItem('leto-guest', data.token); } catch { /* same */ }
  return session.set(data.token) ? '' : "Your browser is blocking storage for this site, so it can't give you a guest pass.";
}
// Asks Leto's program something. Always answers { ok, status, data }, and never throws.
async function ask(path, body) {
  const token = session.get(), headers = token ? { authorization: `Bearer ${token}` } : {};
  if (body) headers['content-type'] = 'application/json';
  try {
    const res = await fetch(`${API}/api/${path}`, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(20000) });
    const data = await res.json().catch(() => ({ error: 'Leto needs a restart before this works.' }));
    return { ok: res.ok, status: res.status, data };
  } catch { return { ok: false, status: 0, data: { error: "Leto is asleep, so this can't be reached right now. Try again later." } }; }
}
// Counts somebody arriving. Moving from one of our own pages to another is still the same visit.
function countVisit(page) {
  let from = ''; try { from = new URL(document.referrer).hostname; } catch { /* typed in, or hidden */ }
  if (from !== location.hostname && from !== new URL(LETO).hostname) ask('hit', { page, ref: document.referrer });
}
