/* ---------- Fees ---------- */
function fstat(s, m) { const p = paidIn(s.id, m), b = s.fee - p; return b <= 0 ? '<span class="tag ok">Cleared</span>' : p > 0 ? `<span class="tag warn">Partial, due ${rs(b)}</span>` : `<span class="tag bad">Unpaid ${rs(b)}</span>` }
function frows() {
  const l = S.students.filter(s => (!ffc || s.cls === ffc) && (s.name + s.father).toLowerCase().includes(qp.toLowerCase()));
  return l.length ? l.map(s => { const b = Math.max(0, s.fee - paidIn(s.id, selMonth)); return `<tr><td>${esc(s.name)}</td><td>${s.cls}</td><td>${rs(s.fee)}</td><td>${rs(paidIn(s.id, selMonth))}</td><td>${fstat(s, selMonth)}</td>
 <td><input type="number" min="1" id="pay${s.id}" value="${b || ''}" placeholder="Amount"> <button class="btn alt" onclick="pay(${s.id})">Save</button> <button class="lnk" onclick="hist(${s.id})">History</button></td></tr>` }).join('') : '<tr><td colspan="6" class="empty">No students match.</td></tr>'
}
function fee() {
  const st = S.students.filter(s => !ffc || s.cls === ffc), got = st.reduce((a, s) => a + paidIn(s.id, selMonth), 0), due = st.reduce((a, s) => a + Math.max(0, s.fee - paidIn(s.id, selMonth)), 0);
  const months = Array.from({ length: 10 }, (_, i) => addM(CUR, i - 8));
  return `<h2>Fees</h2><p class="sub">Monthly fee record. Pick a month, record payments and open a student’s history.</p>
 <div class="panel"><div class="bar"><label>Month<select onchange="selMonth=this.value;render()">${months.map(m => `<option value="${m}" ${m === selMonth ? 'selected' : ''}>${mlabel(m)}</option>`).join('')}</select></label>
 <label>Class<select onchange="ffc=this.value;render()">${clsOpts(ffc, 1)}</select></label>
 <label>Search<input value="${esc(qp)}" oninput="qp=this.value;$('tb').innerHTML=frows()" placeholder="Student or father"></label></div>
 <div class="sumline"><span class="tag ok">Collected ${rs(got)}</span><span class="tag bad">Pending ${rs(due)}</span></div>
 <div class="tw"><table><tr><th>Name</th><th>Class</th><th>Monthly fee</th><th>Paid</th><th>Status</th><th>Record payment</th></tr><tbody id="tb">${frows()}</tbody></table></div></div>`
}
async function pay(id) {
  const v = +$('pay' + id).value; if (!(v > 0)) { toast('Enter an amount'); return }
  try {
    S.pay.push(await api('POST', '/payments', { student_id: id, month: selMonth, amount: v, date: today() }));
    const y = window.scrollY; render(); window.scrollTo(0, y); toast('Payment recorded for ' + mlabel(selMonth));
  } catch (e) { toast(e.message) }
}
function hist(id) {
  const s = S.students.find(x => x.id === id), ms = []; for (let m = s.since || CUR; m <= CUR; m = addM(m, 1)) ms.push(m);
  const ps = S.pay.filter(p => p.sid === id).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  dlg(`<h3>${esc(s.name)}, Class ${s.cls}</h3><p class="sub" style="margin-bottom:12px">Monthly fee ${rs(s.fee)}</p>
 <div class="tw" style="max-height:34vh;overflow-y:auto"><table style="min-width:440px"><tr><th>Month</th><th>Paid</th><th>Balance</th><th>Status</th></tr>${ms.reverse().map(m => `<tr><td>${mlabel(m)}</td><td>${rs(paidIn(id, m))}</td><td>${rs(Math.max(0, s.fee - paidIn(id, m)))}</td><td>${fstat(s, m)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">No months yet.</td></tr>'}</table></div>
 <h3 style="margin:16px 0 8px;font-size:16px">Payment history</h3>
 <div class="tw" style="max-height:30vh;overflow-y:auto"><table style="min-width:440px"><tr><th>Date</th><th>For month</th><th>Amount</th><th></th></tr>${ps.length ? ps.map(p => `<tr><td>${new Date(p.date + 'T00:00').toDateString()}</td><td>${mlabel(p.month)}</td><td>${rs(p.amt)}</td><td><button class="del" onclick="delPay(${p.id},${id})">Remove</button></td></tr>`).join('') : '<tr><td colspan="4" class="empty">No payments yet.</td></tr>'}</table></div>
 <div class="acts"><button class="btn" onclick="closeD()">Close</button></div>`)
}
async function delPay(pid, sid) {
  if (!confirm('Remove this payment entry?')) return;
  try { await api('DELETE', '/payments/' + pid); S.pay = S.pay.filter(p => p.id !== pid); hist(sid); render() }
  catch (e) { toast(e.message) }
}
