const $ = id => document.getElementById(id);
const CATS = ['Pocket money','Food and snacks','Travel','Books','Entertainment','Other'];
const COLORS = ['#2f6fed','#e8743b','#2fa36b','#a05bd6','#e0b400','#8b93a7'];
let entries = JSON.parse(localStorage.getItem('mw_entries') || '[]');
let goal = JSON.parse(localStorage.getItem('mw_goal') || 'null');
let editingId = null;

const todayStr = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
};
const inr = n => '₹' + Math.round(n * 100) / 100;
const save = () => {
  localStorage.setItem('mw_entries', JSON.stringify(entries));
  localStorage.setItem('mw_goal', JSON.stringify(goal));
};

function validDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00');
  return !isNaN(d) && d.toISOString().slice(0,10) === s;
}

$('date').value = todayStr();
CATS.forEach(c => { const o = document.createElement('option'); o.textContent = c; $('fCategory').appendChild(o); });

$('entryForm').addEventListener('submit', e => {
  e.preventDefault();
  const date = $('date').value, type = $('type').value, category = $('category').value;
  const amount = parseFloat($('amount').value), note = $('note').value.trim();
  let err = '';
  if (!date || !validDate(date)) err = 'Please enter a valid date.';
  else if (date > todayStr()) err = 'Date cannot be in the future.';
  else if ($('amount').value === '' || isNaN(amount)) err = 'Please enter an amount.';
  else if (amount <= 0) err = 'Amount must be more than zero.';
  $('error').textContent = err;
  if (err) return;
  if (editingId) {
    const i = entries.findIndex(x => x.id === editingId);
    entries[i] = { id: editingId, date, type, category, amount, note };
  } else {
    entries.push({ id: Date.now(), date, type, category, amount, note });
  }
  stopEdit(); save(); render();
});

function stopEdit() {
  editingId = null;
  $('entryForm').reset();
  $('date').value = todayStr();
  $('formTitle').textContent = 'Add entry';
  $('saveBtn').textContent = 'Add';
  $('cancelBtn').classList.add('hidden');
  $('error').textContent = '';
}
$('cancelBtn').addEventListener('click', stopEdit);

$('goalForm').addEventListener('submit', e => {
  e.preventDefault();
  const amt = parseFloat($('goalAmount').value), d = $('goalDate').value;
  let err = '';
  if (isNaN(amt) || amt <= 0) err = 'Enter a goal amount above zero.';
  else if (!d || !validDate(d)) err = 'Enter a valid target date.';
  else if (d <= todayStr()) err = 'Target date must be in the future.';
  $('goalError').textContent = err;
  if (err) return;
  goal = { amount: amt, date: d };
  save(); render();
});

function totals() {
  let tin = 0, tout = 0; const byCat = {};
  entries.forEach(x => {
    if (x.type === 'in') tin += x.amount;
    else { tout += x.amount; byCat[x.category] = (byCat[x.category] || 0) + x.amount; }
  });
  return { tin, tout, bal: tin - tout, byCat };
}

function drawChart(byCat, tout) {
  const c = $('chart'), g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  $('legend').innerHTML = '';
  if (!tout) { g.fillStyle = '#8b93a7'; g.font = '14px sans-serif'; g.fillText('No expenses yet', 110, 110); return; }
  let start = -Math.PI / 2;
  Object.keys(byCat).forEach(cat => {
    const slice = byCat[cat] / tout * Math.PI * 2;
    const col = COLORS[CATS.indexOf(cat) % COLORS.length];
    g.beginPath(); g.moveTo(110, 110); g.arc(110, 110, 100, start, start + slice); g.closePath();
    g.fillStyle = col; g.fill(); start += slice;
    const s = document.createElement('span');
    s.innerHTML = '<i style="background:' + col + '"></i>' + cat + ' ' + Math.round(byCat[cat] / tout * 100) + '%';
    $('legend').appendChild(s);
  });
}

function alerts(t) {
  const a = [];
  if (goal) {
    const need = goal.amount - t.bal;
    const days = Math.ceil((new Date(goal.date + 'T00:00:00') - new Date(todayStr() + 'T00:00:00')) / 86400000);
    if (need <= 0) a.push('Goal reached! You have saved your target amount.');
    else if (days <= 0) a.push('Your goal date has passed. You still need ' + inr(need) + '.');
    else a.push('Save ' + inr(Math.ceil(need / days)) + ' a day to reach your goal in ' + days + ' days.');
  } else a.push('Set a savings goal to get a daily saving tip.');
  if (t.tout > 0) {
    let top = null;
    Object.keys(t.byCat).forEach(c => { if (!top || t.byCat[c] > t.byCat[top]) top = c; });
    a.push(top + ' are ' + Math.round(t.byCat[top] / t.tout * 100) + '% of your spending.');
  } else a.push('Add an expense to see where your money goes.');
  return a;
}

function render() {
  const t = totals();
  $('totalIn').textContent = inr(t.tin);
  $('totalOut').textContent = inr(t.tout);
  $('balance').textContent = inr(t.bal);
  drawChart(t.byCat, t.tout);
  if (goal) {
    const pct = Math.max(0, Math.min(100, t.bal / goal.amount * 100));
    $('bar').style.width = pct + '%';
    $('goalText').textContent = inr(Math.max(0, t.bal)) + ' of ' + inr(goal.amount) + ' (' + Math.round(pct) + '%) by ' + goal.date;
  } else { $('bar').style.width = '0'; $('goalText').textContent = 'No goal set yet.'; }
  $('alerts').innerHTML = alerts(t).map(x => '<li>' + x + '</li>').join('');
  renderList();
}

function renderList() {
  const q = $('search').value.toLowerCase(), fc = $('fCategory').value, from = $('fFrom').value, to = $('fTo').value;
  const rows = entries.filter(x =>
    (!fc || x.category === fc) && (!from || x.date >= from) && (!to || x.date <= to) &&
    (!q || (x.note + ' ' + x.category).toLowerCase().includes(q))
  ).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const ul = $('list'); ul.innerHTML = '';
  if (!rows.length) { ul.innerHTML = '<li>No records found.</li>'; return; }
  rows.forEach(x => {
    const li = document.createElement('li');
    const left = document.createElement('div');
    const amt = document.createElement('span');
    amt.className = x.type; amt.textContent = (x.type === 'in' ? '+' : '-') + inr(x.amount);
    const meta = document.createElement('div');
    meta.className = 'meta'; meta.textContent = x.date + ' · ' + x.category + (x.note ? ' · ' + x.note : '');
    left.appendChild(amt); left.appendChild(meta);
    const act = document.createElement('div'); act.className = 'actions';
    const eb = document.createElement('button'); eb.textContent = 'Edit'; eb.onclick = () => startEdit(x.id);
    const db = document.createElement('button'); db.textContent = 'Delete'; db.className = 'secondary'; db.onclick = () => del(x.id);
    act.appendChild(eb); act.appendChild(db);
    li.appendChild(left); li.appendChild(act); ul.appendChild(li);
  });
}

function startEdit(id) {
  const x = entries.find(e => e.id === id); if (!x) return;
  editingId = id;
  $('date').value = x.date; $('type').value = x.type; $('category').value = x.category;
  $('amount').value = x.amount; $('note').value = x.note;
  $('formTitle').textContent = 'Edit entry'; $('saveBtn').textContent = 'Update';
  $('cancelBtn').classList.remove('hidden');
  window.scrollTo({ top: $('entryForm').offsetTop - 60, behavior: 'smooth' });
}
function del(id) {
  if (!confirm('Delete this record?')) return;
  entries = entries.filter(e => e.id !== id);
  if (editingId === id) stopEdit();
  save(); render();
}

['search', 'fCategory', 'fFrom', 'fTo'].forEach(id => $(id).addEventListener('input', renderList));
if (goal) { $('goalAmount').value = goal.amount; $('goalDate').value = goal.date; }
render();
