const $ = (id) => document.getElementById(id);
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const num = (n) => n.toLocaleString('en-US'), many = (n, one, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`;
const nice = (day) => new Date(`${day}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
const long = (s) => (s < 3600 ? `${Math.floor(s / 60)} min` : s < 172800 ? `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min` : `${Math.floor(s / 86400)} days`);
const shown = {}; // redraw a part only when it changed, so nothing jumps while you read it
const fill = (id, data, draw) => { const key = JSON.stringify(data); if (shown[id] === key) return; shown[id] = key; $(id).replaceChildren(...draw(data)); };

const table = (heads, rows) => el('table', '', el('thead', '', el('tr', '', ...heads.map((h, i) => el('th', i ? 'n' : '', h)))), el('tbody', '', ...rows.map((r) => el('tr', '', ...r.map((c, i) => el('td', i ? 'n' : '', c))))));
const list = (rows, blank) => (d) => (d.length ? [table([rows, 'Visits'], d.map((r) => [r.name || blank, num(r.n)]))] : [el('p', 'empty', 'No visits yet.')]);

function chart(title, heads, key, detail) {
  return (days) => {
    const most = Math.max(...days.map((d) => d[key])), bars = el('div', 'bars'), tip = el('div', 'tip'); tip.hidden = true;
    const plot = el('div', 'plot', el('span', 'peak', most ? num(most) : ''), tip, bars);
    for (const d of days) {
      const bar = el('i'), slot = el('div', '', bar); bar.style.height = most ? `${(d[key] / most) * 100}%` : '0';
      slot.onpointerenter = () => { tip.replaceChildren(el('strong', '', num(d[key])), ` ${detail(d)}, ${nice(d.day)}`); tip.hidden = false; const x = slot.offsetLeft + slot.offsetWidth / 2 - tip.offsetWidth / 2; tip.style.left = `${Math.max(0, Math.min(x, plot.offsetWidth - tip.offsetWidth))}px`; };
      slot.onpointerleave = () => { tip.hidden = true; };
      bars.append(slot);
    }
    bars.setAttribute('role', 'img'); bars.setAttribute('aria-label', `${title}, highest day ${num(most)}`);
    return [el('h2', '', title), plot, el('div', 'ends', el('span', '', nice(days[0].day)), el('span', '', 'Today')),
      el('details', '', el('summary', '', 'See the numbers'), el('div', 'scroll', table(heads, [...days].reverse().map((d) => [nice(d.day), ...(key === 'visits' ? [num(d.visits), num(d.people)] : [num(d.messages)])]))))];
  };
}

async function manage(user, what, sure) {
  if (!confirm(sure)) return;
  const { ok, data } = await ask('manage', { id: user.id, do: what });
  $('note').textContent = !ok ? data.error : data.password ? `New password for ${user.name}: ${data.password}  Send it to them now, it won't be shown again.` : 'Done.';
  $('note').classList.toggle('good', ok); $('note').hidden = false; load();
}
const act = (label, fn) => { const b = el('button', 'quiet', label); b.type = 'button'; b.onclick = fn; return b; };
const people = ({ users, local }) => (users.length ? [table(['Username', 'Messages', 'Joined', 'Last here', ''], users.map((u) => [
  el('span', '', u.name, ...(u.admin ? [el('span', 'tag', 'Owner')] : [])), num(u.messages), ago(u.joined), ago(u.seen),
  u.admin && !local ? '' : el('div', 'row',
    ...(local ? [u.admin ? act('Remove owner', () => manage(u, 'visitor', `Stop ${u.name} from opening the console?`)) : act('Make owner', () => manage(u, 'owner', `Let ${u.name} open this console from anywhere? Leto will also treat them as his human.`))] : []),
    act('Reset password', () => manage(u, 'reset', `Give ${u.name} a new password? Their old one stops working.`)), act('Delete', () => manage(u, 'delete', `Delete the account ${u.name}? This can't be undone.`)))]))] : [el('p', 'empty', 'Nobody has made an account yet.')]);

let busy = false;
async function load() {
  if (busy) return; busy = true;
  const { ok, status, data } = await ask(`console?days=${$('range').value}`); busy = false;
  if (!ok) {
    $('fresh').textContent = status ? '' : data.error;
    if (status) { $('open').hidden = true; $('shut').hidden = false; $('why').textContent = status === 401 ? "This page is for Leto's human. Log in with your owner account." : data.error; }
    return;
  }
  const v = data, L = v.leto; $('shut').hidden = true; $('open').hidden = false;
  $('fresh').textContent = `Updated ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  fill('stats', [['Messages to Leto', num(v.messages.total), `${num(v.messages.today)} today. You ${num(v.messages.owner)}, accounts ${num(v.messages.members)}, guests ${num(v.messages.total - v.messages.owner - v.messages.members)}`], ['Visits today', num(v.today.visits), `by ${many(v.today.people, 'person', 'people')}, ${num(v.visits)} all time`], ['Watching right now', num(v.watching), 'people with Leto open'], ['Accounts', num(v.accounts), 'signed up']],
    (d) => d.map(([name, big, small]) => el('section', 'box stat', el('h2', '', name), el('b', '', big), el('span', '', small))));
  fill('visits', v.days, chart('Visits per day', ['Day', 'Visits', 'People'], 'visits', (d) => `${d.visits === 1 ? 'visit' : 'visits'} by ${many(d.people, 'person', 'people')}`));
  fill('messages', v.days, chart('Messages per day', ['Day', 'Messages'], 'messages', (d) => (d.messages === 1 ? 'message' : 'messages')));
  fill('refs', v.refs, list('Site', 'Typed in or unknown')); fill('devices', v.devices, list('Device', 'Unknown'));
  fill('users', { users: v.users, local: v.local }, people);
  fill('leto', [['Status', L.note || L.status], ['Doing', `${L.action} at the ${L.place}, feeling ${L.mood}`], ['Battery', `${Math.round(L.battery)}%`], ['Brain', L.name], ['Spent today', L.spent === null ? 'nothing, he runs locally' : `$${L.spent.toFixed(3)} of $${L.cap.toFixed(2)}`], ['Running for', long(L.up)], ['Made', `${many(L.builds, 'building')}, ${many(L.songs, 'song')}`]],
    (d) => d.flatMap(([k, t]) => [el('dt', '', k), el('dd', '', t)]));
  fill('log', v.log, (d) => (d.length ? [...d].reverse().map((l) => el('div', l.level, el('time', '', new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })), l.text)) : [el('p', 'empty', 'Nothing logged yet.')]));
  $('since').textContent = `Counting since ${new Date(v.since).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}. Visits while Leto's computer is off can't be counted. No cookies are used and no addresses are stored.`;
}
$('range').onchange = load;
load(); setInterval(() => { if (!document.hidden) load(); }, 10000);
