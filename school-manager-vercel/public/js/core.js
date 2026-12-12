/* App state, navigation and dialog helpers */
let S = null;   // all data loaded from the database
let tab = 'dash', selCls = '5', selDate = today(), selMonth = CUR, q = '', fc = '', qp = '', ffc = '', schMode = 'cls', selT = 0, tmpPhoto = '';

function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 2200) }
const inCls = c => S.students.filter(s => s.cls === c);
const clsOpts = (sel, all) => (all ? '<option value="">All</option>' : '') + CLS.map(c => `<option value="${c}" ${c === sel ? 'selected' : ''}>${c}</option>`).join('');
const clsSel = fn => `<label>Class<select onchange="${fn}(this.value)">${clsOpts(selCls)}</select></label>`;
const paidIn = (sid, m) => S.pay.filter(p => p.sid === sid && p.month === m).reduce((a, p) => a + p.amt, 0);

function go(t) { tab = t; qp = ''; render() }
function setC(v) { selCls = v; render() }
function dlg(h) { $('dlg').innerHTML = h; $('dlg').showModal() }
function closeD() { $('dlg').close() }

function renderNav() {
  $('nav').innerHTML = TABS.map(t => `<button class="${t[0] === tab ? 'on' : ''}" onclick="go('${t[0]}')">${t[1]}</button>`).join('');
}
function render() {
  renderNav();
  if (!S) return;
  $('main').innerHTML = ({ dash, stu, tea: () => people('tea'), sta: () => people('sta'), att, fee, res, sch })[tab]();
}

/* First load: fetch everything from the server */
async function init() {
  renderNav();
  $('main').innerHTML = '<p class="empty">Loading…</p>';
  try {
    S = await api('GET', '/bootstrap');
    render();
  } catch (e) {
    $('main').innerHTML = `<div class="panel"><h3>Could not load data</h3><p class="sub">${esc(e.message)}</p><button class="btn" onclick="init()">Try again</button></div>`;
  }
}
