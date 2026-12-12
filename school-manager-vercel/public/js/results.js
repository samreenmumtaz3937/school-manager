/* ---------- Results ---------- */
const tot = (c, s) => (S.totals[c] && S.totals[c][s]) || 100;
const grade = p => p >= 80 ? 'A+' : p >= 70 ? 'A' : p >= 60 ? 'B' : p >= 50 ? 'C' : p >= 40 ? 'D' : 'F';
function res() {
  const l = inCls(selCls), T = SUB.reduce((a, x) => a + tot(selCls, x), 0);
  return `<h2>Results</h2><p class="sub">Set the total marks for each subject, then enter the marks obtained.</p>
 <div class="panel"><h3>Total marks per subject, Class ${selCls}</h3><div class="bar">${clsSel('setC')}${SUB.map(x => `<label>${x}<input type="number" min="1" style="width:90px" value="${tot(selCls, x)}" onchange="setTot('${x}',this.value)"></label>`).join('')}<span class="tag lv">Overall total ${T}</span></div></div>
 <div class="panel"><div class="tw"><table><tr><th>Name</th>${SUB.map(x => `<th>${x}<small>out of ${tot(selCls, x)}</small></th>`).join('')}<th>Total<small>out of ${T}</small></th><th>%</th><th>Grade</th></tr>
 ${l.length ? l.map(s => {
    const m = s.marks, done = SUB.every(x => m[x] !== undefined && m[x] !== ''), t = SUB.reduce((a, x) => a + (+m[x] || 0), 0), p = t / T * 100;
    return `<tr><td>${esc(s.name)}</td>${SUB.map(x => `<td><input type="number" min="0" max="${tot(selCls, x)}" value="${m[x] ?? ''}" onchange="setM(${s.id},'${x}',this.value)" aria-label="${x} marks for ${esc(s.name)}"></td>`).join('')}<td>${t}</td><td>${done ? p.toFixed(1) : '—'}</td><td>${done ? `<span class="tag ${p >= 40 ? 'ok' : 'bad'}">${grade(p)}</span>` : '—'}</td></tr>`
  }).join('') : '<tr><td colspan="8" class="empty">No students in this class.</td></tr>'}</table></div></div>`
}
async function setTot(sub, v) {
  const n = Math.max(1, Math.round(+v) || 100);
  try {
    await api('PUT', '/totals', { cls: selCls, subject: sub, total: n });
    (S.totals[selCls] = S.totals[selCls] || {})[sub] = n;
    inCls(selCls).forEach(s => { if (s.marks[sub] !== undefined && s.marks[sub] !== '' && s.marks[sub] > n) s.marks[sub] = n });
    render();
  } catch (e) { toast(e.message); render() }
}
async function setM(id, sub, v) {
  const s = S.students.find(x => x.id === id);
  try { const r = await api('PUT', '/marks', { student_id: id, subject: sub, marks: v }); s.marks[sub] = r.marks; render() }
  catch (e) { toast(e.message); render() }
}
