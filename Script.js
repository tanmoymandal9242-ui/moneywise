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
    else a.push('Save ' +
