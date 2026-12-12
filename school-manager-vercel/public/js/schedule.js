/* ---------- Schedule (timetable) ---------- */
const tname = id => { const t = S.teachers.find(x => x.id === id); return t ? t.name : '' };
function sch() {
  const T = S.teachers; if (!T.some(t => t.id === selT)) selT = T.length ? T[0].id : 0;
  const dn = new Date().getDay() - 1;
  const ctl = `<div class="bar"><label>View by<select onchange="schMode=this.value;render()"><option value="cls" ${schMode === 'cls' ? 'selected' : ''}>Class</option><option value="tch" ${schMode === 'tch' ? 'selected' : ''}>Teacher</option></select></label>
 ${schMode === 'cls' ? clsSel('setC') : `<label>Teacher<select onchange="selT=+this.value;render()">${T.map(t => `<option value="${t.id}" ${t.id === selT ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>`}</div>`;
  const cell = (di, pi) => {
    if (schMode === 'cls') { const c = S.sched[selCls][di][pi]; return `<td><button class="cell ${c.sub === 'Free' ? 'free' : ''}" onclick="openCell(${di},${pi})"><b>${esc(c.sub)}</b><small>${c.t ? esc(tname(c.t)) : 'No teacher'}</small></button></td>` }
    const hit = CLS.filter(c => S.sched[c][di][pi].t === selT);
    return `<td>${hit.length ? hit.map(c => `<span class="tag ${hit.length > 1 ? 'bad' : 'ok'}">Class ${c}, ${esc(S.sched[c][di][pi].sub)}</span>`).join(' ') : '—'}</td>`
  };
  const rows = PER.map((p, pi) => (pi === 3 ? '<tr class="brk"><td colspan="7">Break 10:00 to 10:30</td></tr>' : '') + `<tr><th>Period ${pi + 1}<small>${p}</small></th>${DAYS.map((_, di) => cell(di, pi)).join('')}</tr>`).join('');
  return `<h2>Schedule</h2><p class="sub">${schMode === 'cls' ? 'Tap a period to change its subject or teacher.' : 'Teacher view. Red means the teacher is booked in two classes at once.'}</p>
 <div class="panel">${ctl}<div class="tw"><table style="min-width:760px"><tr><th></th>${DAYS.map((d, i) => `<th class="${i === dn ? 'now' : ''}">${d}</th>`).join('')}</tr>${T.length || schMode === 'cls' ? rows : ''}</table></div></div>`
}
function openCell(di, pi) {
  const c = S.sched[selCls][di][pi];
  dlg(`<h3>Class ${selCls}, ${DAYS[di]} period ${pi + 1} (${PER[pi]})</h3><div class="fg">
 <label>Subject<select id="c_s" onchange="autoT(this.value)">${ALLS.concat(['Free']).map(s => `<option ${s === c.sub ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
 <label>Teacher<select id="c_t"><option value="">No teacher</option>${S.teachers.map(t => `<option value="${t.id}" ${t.id === c.t ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label></div>
 <div class="acts"><button class="btn alt" onclick="closeD()">Cancel</button><button class="btn" onclick="saveCell(${di},${pi})">Save</button></div>`)
}
function autoT(sub) { const t = S.teachers.find(x => x.subject === sub); $('c_t').value = t ? t.id : '' }
async function saveCell(di, pi) {
  const sub = $('c_s').value, t = +$('c_t').value || 0;
  const clash = t && CLS.find(c => c !== selCls && S.sched[c][di][pi].t === t);
  if (clash && !confirm(tname(t) + ' is already teaching Class ' + clash + ' in this period. Assign anyway?')) return;
  try {
    await api('PUT', '/schedule', { cls: selCls, day: di, period: pi, subject: sub, teacher_id: sub === 'Free' ? 0 : t });
    S.sched[selCls][di][pi] = { sub, t: sub === 'Free' ? 0 : t };
    closeD(); render(); toast('Schedule updated');
  } catch (e) { toast(e.message) }
}
