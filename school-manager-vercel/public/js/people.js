/* ---------- Teachers and staff ---------- */
const KIND = {
  tea: { key: 'teachers', path: '/teachers', title: 'Teachers', one: 'teacher', sub: 'Manage teaching staff and class-teacher assignments.', f: [['name', 'Full name', 'text'], ['subject', 'Subject', 'text', 1], ['qual', 'Qualification', 'text'], ['cls', 'Class teacher of', 'sel'], ['phone', 'Phone', 'text'], ['salary', 'Monthly salary (Rs)', 'number']] },
  sta: { key: 'staff', path: '/staff', title: 'Staff', one: 'staff member', sub: 'Principal, accounts, office and support staff.', f: [['name', 'Full name', 'text'], ['role', 'Role', 'text'], ['phone', 'Phone', 'text'], ['salary', 'Monthly salary (Rs)', 'number']] }
};
const pcell = (k, x) => k === 'salary' ? rs(x.salary) : k === 'cls' ? (x.cls ? 'Class ' + x.cls : '—') : esc(x[k]) || '—';
function prows(kind) {
  const K = KIND[kind];
  const l = S[K.key].filter(x => K.f.map(f => x[f[0]]).join(' ').toLowerCase().includes(qp.toLowerCase()));
  return l.length ? l.map(x => `<tr>${K.f.map(f => `<td>${pcell(f[0], x)}</td>`).join('')}<td><button class="lnk" onclick="openP('${kind}',${x.id})">Edit</button><button class="del" onclick="delP('${kind}',${x.id})">Remove</button></td></tr>`).join('') : `<tr><td colspan="${K.f.length + 1}" class="empty">No ${K.title.toLowerCase()} match.</td></tr>`
}
function people(kind) {
  const K = KIND[kind];
  return `<h2>${K.title}</h2><p class="sub">${K.sub}</p><div class="panel"><div class="bar"><label>Search<input value="${esc(qp)}" oninput="qp=this.value;$('tb').innerHTML=prows('${kind}')" placeholder="Search ${K.title.toLowerCase()}"></label><button class="btn y" onclick="openP('${kind}')">Add ${K.one}</button></div>
 <div class="tw"><table><tr>${K.f.map(f => `<th>${f[1].replace(' (Rs)', '')}</th>`).join('')}<th></th></tr><tbody id="tb">${prows(kind)}</tbody></table></div></div>`
}
function openP(kind, id) {
  const K = KIND[kind], x = id ? S[K.key].find(y => y.id === id) : {};
  const fld = f => {
    const [k, l, t, dl] = f, v = x[k] ?? '';
    if (t === 'sel') return `<label>${l}<select id="p_${k}"><option value="">None</option>${CLS.map(c => `<option value="${c}" ${c === v ? 'selected' : ''}>Class ${c}</option>`).join('')}</select></label>`;
    return `<label>${l}<input id="p_${k}" type="${t}" ${t === 'number' ? 'min="0"' : ''} value="${esc(v)}" ${dl ? 'list="subs"' : ''}></label>`
  };
  dlg(`<h3>${id ? 'Edit' : 'Add'} ${K.one}</h3><div class="fg">${K.f.map(fld).join('')}</div><datalist id="subs">${ALLS.map(s => `<option value="${s}">`).join('')}</datalist>
 <div class="acts"><button class="btn alt" onclick="closeD()">Cancel</button><button class="btn" onclick="saveP('${kind}',${id || 0})">Save</button></div>`)
}
async function saveP(kind, id) {
  const K = KIND[kind], d = {};
  K.f.forEach(f => { const v = $('p_' + f[0]).value.trim(); d[f[0]] = f[2] === 'number' ? (+v || 0) : v });
  if (!d.name) { toast('Enter a name'); return }
  try {
    if (id) { const row = await api('PUT', K.path + '/' + id, d), i = S[K.key].findIndex(y => y.id === id); S[K.key][i] = row }
    else S[K.key].push(await api('POST', K.path, d));
    closeD(); render(); toast(id ? 'Updated' : 'Added');
  } catch (e) { toast(e.message) }
}
async function delP(kind, id) {
  const K = KIND[kind], x = S[K.key].find(y => y.id === id); if (!x || !confirm('Remove ' + x.name + '?')) return;
  try {
    await api('DELETE', K.path + '/' + id);
    S[K.key] = S[K.key].filter(y => y.id !== id);
    if (kind === 'tea') Object.values(S.sched).forEach(w => w.forEach(d => d.forEach(c => { if (c.t === id) c.t = 0 })));
    render(); toast('Removed');
  } catch (e) { toast(e.message) }
}
