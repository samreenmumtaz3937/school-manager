/* ---------- Dashboard ---------- */
function dash() {
  const st = S.students, a = S.att[today()] || {}, marked = st.filter(s => a[s.id]).length, pres = st.filter(s => a[s.id] === 'P' || a[s.id] === 'T').length;
  const got = st.reduce((s, x) => s + paidIn(x.id, CUR), 0), due = st.reduce((s, x) => s + Math.max(0, x.fee - paidIn(x.id, CUR)), 0);
  const rows = CLS.filter(c => inCls(c).length).map(c => { const l = inCls(c), n = k => l.filter(s => a[s.id] === k).length; return `<tr><td>Class ${c}</td><td>${l.length}</td><td>${l.some(s => a[s.id]) ? (n('P') + n('T')) + ' / ' + l.length : '<span style="color:var(--mute)">Not marked</span>'}</td></tr>` }).join('');
  return `<h2>Dashboard</h2><p class="sub">Today, ${new Date().toDateString()}</p>
 <div class="grid"><div class="stat"><b>${st.length}</b><span>Students enrolled</span></div>
 <div class="stat"><b>${S.teachers.length}</b><span>Teachers</span></div>
 <div class="stat"><b>${S.staff.length}</b><span>Other staff</span></div>
 <div class="stat"><b>${marked ? Math.round(pres / marked * 100) + '%' : '—'}</b><span>Present today (${marked} marked)</span></div>
 <div class="stat"><b>${rs(got)}</b><span>Fees collected, ${mlabel(CUR)}</span></div>
 <div class="stat"><b>${rs(due)}</b><span>Fees pending, ${mlabel(CUR)}</span></div></div>
 <div class="panel"><h3>Today’s attendance by class</h3><div class="tw"><table><tr><th>Class</th><th>Students</th><th>Present today</th></tr>${rows || '<tr><td colspan="3" class="empty">No students yet. Add one under Students.</td></tr>'}</table></div></div>`
}
