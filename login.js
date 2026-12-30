const $ = (id) => document.getElementById(id);
let joining = location.hash === '#new';
const say = (id, text, good = false) => { $(id).textContent = text; $(id).hidden = !text; $(id).classList.toggle('good', good); };

function mode() {
  $('title').textContent = joining ? 'Make an account' : 'Log in';
  $('blurb').textContent = joining ? 'So Leto can tell you apart from the duck.' : "Leto will know it's you. He won't make a fuss.";
  $('go').textContent = joining ? 'Make account' : 'Log in';
  $('swapText').textContent = joining ? 'Already have one?' : 'New here?'; $('swap').textContent = joining ? 'Log in' : 'Make an account';
  $('nameHint').hidden = $('passHint').hidden = !joining;
  $('password').autocomplete = joining ? 'new-password' : 'current-password';
  say('says', '');
}
function inside(user) {
  $('enter').hidden = !!user; $('inside').hidden = !user;
  if (user) { $('who').textContent = user.name; $('console').hidden = !user.admin; }
}
$('swap').onclick = () => { joining = !joining; mode(); $('username').focus(); };
$('peek').onclick = () => { const show = $('password').type === 'password'; $('password').type = show ? 'text' : 'password'; $('peek').textContent = show ? 'Hide' : 'Show'; $('peek').setAttribute('aria-pressed', show); $('face').classList.toggle('shy', !show); $('password').focus(); };
$('password').onfocus = () => $('face').classList.toggle('shy', $('password').type === 'password'); // he looks away
$('password').onblur = () => $('face').classList.remove('shy');

$('form').onsubmit = async (e) => {
  e.preventDefault(); $('go').disabled = true; say('says', '');
  const { ok, data } = await ask(joining ? 'signup' : 'login', { username: $('username').value.trim(), password: $('password').value, stay: $('stay').checked });
  $('go').disabled = false;
  if (!ok) return say('says', data.error);
  $('password').value = '';
  if (!session.set(data.token, $('stay').checked)) return say('says', 'Your browser is blocking storage for this site, so it can\'t remember that you logged in.');
  inside(data.user);
};
$('guest').onclick = async () => { $('guest').disabled = true; const trouble = await enterAsGuest(); $('guest').disabled = false; if (trouble) say('says', trouble); else location.href = '/'; };
$('visit').onclick = () => { location.href = '/'; };
$('console').onclick = () => { location.href = 'console.html'; };
$('out').onclick = async () => { await ask('logout', {}); session.set(null); inside(null); mode(); };
$('change').onsubmit = async (e) => {
  e.preventDefault(); const { ok, data } = await ask('password', { old: $('old').value, password: $('new').value });
  say('saysIn', ok ? 'Password changed. Other devices were logged out.' : data.error, ok); if (ok) $('change').reset();
};
$('erase').onsubmit = async (e) => {
  e.preventDefault(); const { ok, data } = await ask('delete', { password: $('last').value });
  if (!ok) return say('saysIn', data.error);
  session.set(null); $('erase').reset(); inside(null); mode(); say('says', 'Your account is gone.', true);
};
mode();
if (session.get()) ask('me').then(({ ok, data }) => { if (ok && !data.user && !data.guest) session.set(null); if (ok) inside(data.user); });
countVisit('/login');
