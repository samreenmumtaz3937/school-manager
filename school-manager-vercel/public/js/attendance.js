/* ---------- Attendance ---------- */
const STAT = [['P', 'Present'], ['A', 'Absent'], ['T', 'Late'], ['L', 'Leave']];
const cnt = (c, d) => { const a = S.att[d] || {}, l = inCls(c), o = {}; STAT.forEach(x => o[x[0]] = l.filter(s => a[s.id] === x[0]).length); o.N = l.filter(s => !a[s.id]).length; return o };
function att() {
  const l = inCls(selCls), a = S.att[selDate] || {}, n = cnt(selCls, selDate);
  const dates = Object.keys(S.att).filter(d => l.some(s => S.att[d][s.id])).sort().reverse();
  return `<h2>Attendance</h2><p class="sub">Tap a status. Changes save instantly. Pick any past date to view or correct it.</p>
 <div class="panel"><div class="bar">${clsSel('setC')}<label>Date<input type="date" value="${selDate}" onchange="setD(this.value)"></label>
 <button class="btn alt" onclick="setD(addD(selDate,-1))">Previous day</button><button class="btn alt" onclick="setD(addD(selDate,1))">Next day</button><button class="btn alt" onclick="setD(today())">Today</button>
 <button class="btn y" onclick="allP()">Mark all present</button></div>
 <div class="sumline"><span class="tag ok">Present ${n.P}</span><span class="tag bad">Absent ${n.A}</span><span class="tag warn">Late ${n.T}</span><span class="tag lv">Leave ${n.L}</span><span class="tag lv">Not marked ${n.N}</span></div>
 <div class="tw"><table><tr><th>Roll</th><th>Name</th><th>Status</th></tr>${l.length ? l.map(s => `<tr><td>${s.roll}</td><td>${av(s)}${esc(s.name)}</td><td><div class="chips">${STAT.map(x => `<button class="${x[0]} ${a[s.id] === x[0] ? 'on' : ''}" onclick="mark(${s.id},'${x[0]}')">${x[1]}</button>`).join('')}</div></td></tr>`).join('') : '<tr><td colspan="3" class="empty">No students in this class.</td></tr>'}</table></div></div>
 <div class="panel"><h3>Past records, Class ${selCls}</h3><div class="tw"><table><tr><th>Date</th><th>Present</th><th>Absent</th><th>Late</th><th>Leave</th><th></th></tr>
 ${dates.length ? dates.map(d => { const c = cnt(selCls, d); return `<tr class="${d === selDate ? 'sel' : ''}"><td>${new Date(d + 'T00:00').toDateString()}</td><td>${c.P}</td><td>${c.A}</td><td>${c.T}</td><td>${c.L}</td><td><button class="lnk" onclick="setD('${d}')">View</button></td></tr>` }).join('') : '<tr><td colspan="6" class="empty">No attendance saved for this class yet.</td></tr>'}</table></div></div>`
}
function setD(v) { selDate = v || today(); render() }
async function mark(id, v) {
  const day = (S.att[selDate] = S.att[selDate] || {}), old = day[id];
  day[id] = v; render();                                   // show it instantly
  try { await api('PUT', '/attendance', { date: selDate, student_id: id, status: v }) }
  catch (e) { if (old) day[id] = old; else delete day[id]; render(); toast(e.message) }   // undo if the server refused
}
async function allP() {
  const ids = inCls(selCls).map(s => s.id); if (!ids.length) return;
  try {
    await api('POST', '/attendance/bulk', { date: selDate, student_ids: ids, status: 'P' });
    const day = (S.att[selDate] = S.att[selDate] || {}); ids.forEach(i => day[i] = 'P');
    render(); toast('All marked present');
  } catch (e) { toast(e.message) }
}
