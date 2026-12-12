/* Constants and small helper functions shared by every page */
const SUB = ['Maths', 'English', 'Urdu', 'Science'], EXTRA = ['Islamiat', 'Computer', 'Drawing'], ALLS = SUB.concat(EXTRA);
const CLS = Array.from({ length: 10 }, (_, i) => String(i + 1));
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], PER = ['8:00', '8:45', '9:30', '10:30', '11:15', '12:00'];
const TABS = [['dash', 'Dashboard'], ['stu', 'Students'], ['tea', 'Teachers'], ['sta', 'Staff'], ['att', 'Attendance'], ['fee', 'Fees'], ['res', 'Results'], ['sch', 'Schedule']];

const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const fmtD = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => fmtD(new Date());
const addD = (s, n) => { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return fmtD(d) };
const addM = (m, n) => { const [y, mo] = m.split('-').map(Number), d = new Date(y, mo - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1) };
const mlabel = m => new Date(m + '-01T00:00').toLocaleString('en-GB', { month: 'long', year: 'numeric' });
const CUR = today().slice(0, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-PK');
const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
const av = (s, lg) => s.photo ? `<img class="av ${lg ? 'lg' : ''}" src="${esc(s.photo)}" alt="">` : `<span class="av ${lg ? 'lg' : ''}">${esc(initials(s.name))}</span>`;
