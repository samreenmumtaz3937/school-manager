/* ---------- Students ---------- */
function srows() {
  const l = S.students.filter(s => (!fc || s.cls === fc) && [s.name, s.father, s.phone, s.address].join(' ').toLowerCase().includes(q.toLowerCase()));
  return l.length ? l.map(s => `<tr><td>${av(s)}${esc(s.name)}</td><td>${esc(s.father) || '—'}</td><td>${s.cls}</td><td>${s.roll}</td><td>${esc(s.phone) || '—'}</td><td>${esc(s.address) || '—'}</td><td>${rs(s.fee)}</td><td><button class="lnk" onclick="openStu(${s.id})">Edit</button><button class="del" onclick="delStu(${s.id})">Remove</button></td></tr>`).join('') : `<tr><td colspan="8" class="empty">No student matches.</td></tr>`
}
function stu() {
  return `<h2>Students</h2><p class="sub">Add, search, edit and remove student records.</p>
 <div class="panel"><div class="bar"><label>Search<input value="${esc(q)}" oninput="q=this.value;$('tb').innerHTML=srows()" placeholder="Name, father, phone or address"></label>
 <label>Class<select onchange="fc=this.value;$('tb').innerHTML=srows()">${clsOpts(fc, 1)}</select></label>
 <button class="btn y" onclick="openStu()">Add student</button></div>
 <div class="tw"><table><tr><th>Name</th><th>Father</th><th>Class</th><th>Roll</th><th>Phone</th><th>Address</th><th>Monthly fee</th><th></th></tr><tbody id="tb">${srows()}</tbody></table></div></div>`
}
function openStu(id) {
  const s = id ? S.students.find(x => x.id === id) : { name: '', father: '', address: '', cls: selCls, phone: '', fee: 2000, photo: '' }; tmpPhoto = s.photo || '';
  dlg(`<h3>${id ? 'Edit' : 'Add'} student</h3><div class="fg">
 <label>Name<input id="f_n" value="${esc(s.name)}"></label>
 <label>Father’s name<input id="f_f" value="${esc(s.father)}"></label>
 <label>Class<select id="f_c">${clsOpts(s.cls)}</select></label>
 <label>Phone<input id="f_p" value="${esc(s.phone)}" placeholder="03xx-xxxxxxx"></label>
 <label>Monthly fee (Rs)<input id="f_m" type="number" min="0" value="${s.fee}"></label>
 <label class="w">Address<input id="f_a" value="${esc(s.address)}"></label>
 <div class="w" style="display:flex;gap:14px;align-items:center"><span id="pv">${av(s, 1)}</span><label style="flex:1">Photo<input type="file" accept="image/*" onchange="pickPhoto(this)"></label></div></div>
 <div class="acts"><button class="btn alt" onclick="closeD()">Cancel</button><button class="btn" onclick="saveStu(${id || 0})">Save</button></div>`)
}
function pickPhoto(inp) {
  const f = inp.files[0]; if (!f) return; const r = new FileReader();
  r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 160 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); tmpPhoto = c.toDataURL('image/jpeg', .72); $('pv').innerHTML = `<img class="av lg" src="${tmpPhoto}" alt="">` }; im.onerror = () => toast('That file is not a valid image'); im.src = r.result }; r.readAsDataURL(f)
}
async function saveStu(id) {
  const n = $('f_n').value.trim(); if (!n) { toast('Enter the student’s name'); return }
  const d = { name: n, father: $('f_f').value.trim(), cls: $('f_c').value, phone: $('f_p').value.trim(), fee: +$('f_m').value || 0, address: $('f_a').value.trim(), photo: tmpPhoto };
  try {
    if (id) {
      const s = await api('PUT', '/students/' + id, d), i = S.students.findIndex(x => x.id === id);
      S.students[i] = { ...S.students[i], ...s };
    } else S.students.push(await api('POST', '/students', d));
    S.students.sort((a, b) => a.cls - b.cls || a.roll - b.roll);
    closeD(); render(); toast(id ? 'Student updated' : 'Student added');
  } catch (e) { toast(e.message) }
}
async function delStu(id) {
  const s = S.students.find(x => x.id === id); if (!s || !confirm('Remove ' + s.name + '? Their payment history will be removed too.')) return;
  try {
    await api('DELETE', '/students/' + id);
    S.students = S.students.filter(x => x.id !== id); S.pay = S.pay.filter(p => p.sid !== id);
    Object.values(S.att).forEach(d => delete d[id]);
    render(); toast('Student removed');
  } catch (e) { toast(e.message) }
}
