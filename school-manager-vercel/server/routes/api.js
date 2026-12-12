const express = require('express');
const pool = require('../db');

const router = express.Router();

/* ---------- helpers ---------- */
const SUBJECTS = ['Maths', 'English', 'Urdu', 'Science'];                    // graded subjects
const ALL_SUBJECTS = SUBJECTS.concat(['Islamiat', 'Computer', 'Drawing', 'Free']);
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
const int = (v, d = 0) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? n : d; };
const str = (v, max = 200) => String(v == null ? '' : v).trim().slice(0, max);
const classNo = v => { const n = int(v, 0); return n >= 1 && n <= 10 ? n : null; };
const photo = v => (typeof v === 'string' && v.startsWith('data:image/') && v.length < 400000 ? v : '');
const id = req => { const n = int(req.params.id, 0); if (n < 1) throw bad('Invalid id'); return n; };

const STUDENT_SQL = `SELECT id, name, father_name AS father, address, class_no::text AS cls, roll_no AS roll,
  phone, monthly_fee AS fee, photo, since_month AS since FROM students`;
const TEACHER_SQL = `SELECT id, name, subject, qualification AS qual, class_teacher_of::text AS cls, phone, salary FROM teachers`;
const STAFF_SQL = `SELECT id, name, role, phone, salary FROM staff`;
const PAYMENT_SQL = `SELECT id, student_id AS sid, fee_month AS month, amount AS amt, paid_on AS date FROM payments`;

/* ---------- load everything at start-up ---------- */
router.get('/bootstrap', wrap(async (req, res) => {
  const [st, te, sf, pay, att, mk, tot, sc] = await Promise.all([
    pool.query(STUDENT_SQL + ' ORDER BY class_no, roll_no'),
    pool.query(TEACHER_SQL + ' ORDER BY id'),
    pool.query(STAFF_SQL + ' ORDER BY id'),
    pool.query(PAYMENT_SQL + ' ORDER BY id'),
    pool.query('SELECT student_id, att_date, status FROM attendance'),
    pool.query('SELECT student_id, subject, marks FROM marks'),
    pool.query('SELECT class_no, subject, total FROM class_totals'),
    pool.query('SELECT class_no, day_idx, period_idx, subject, teacher_id FROM schedule')
  ]);

  const students = st.rows.map(s => ({ ...s, marks: {} }));
  const byId = Object.fromEntries(students.map(s => [s.id, s]));
  mk.rows.forEach(m => { if (byId[m.student_id]) byId[m.student_id].marks[m.subject] = m.marks == null ? '' : m.marks; });

  const attendance = {};
  att.rows.forEach(a => { (attendance[a.att_date] = attendance[a.att_date] || {})[a.student_id] = a.status; });

  const totals = {};
  tot.rows.forEach(t => { (totals[t.class_no] = totals[t.class_no] || {})[t.subject] = t.total; });

  const sched = {};
  for (let c = 1; c <= 10; c++) sched[c] = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => ({ sub: 'Free', t: 0 })));
  sc.rows.forEach(r => { sched[r.class_no][r.day_idx][r.period_idx] = { sub: r.subject, t: r.teacher_id || 0 }; });

  res.json({ students, teachers: te.rows, staff: sf.rows, pay: pay.rows, att: attendance, totals, sched });
}));

/* ---------- students ---------- */
function studentInput(b) {
  const name = str(b.name, 120);
  if (!name) throw bad('Enter the student’s name');
  const cls = classNo(b.cls);
  if (!cls) throw bad('Choose a class from 1 to 10');
  return { name, father: str(b.father, 120), address: str(b.address, 300), cls, phone: str(b.phone, 30), fee: Math.max(0, int(b.fee)), photo: photo(b.photo) };
}

router.post('/students', wrap(async (req, res) => {
  const d = studentInput(req.body);
  const r = await pool.query(
    `INSERT INTO students(name, father_name, address, class_no, roll_no, phone, monthly_fee, photo, since_month)
     VALUES($1,$2,$3,$4::smallint,(SELECT COALESCE(MAX(roll_no),0)+1 FROM students WHERE class_no=$4::smallint),$5,$6,$7,to_char(CURRENT_DATE,'YYYY-MM'))
     RETURNING id`, [d.name, d.father, d.address, d.cls, d.phone, d.fee, d.photo]);
  const s = (await pool.query(STUDENT_SQL + ' WHERE id=$1', [r.rows[0].id])).rows[0];
  res.status(201).json({ ...s, marks: {} });
}));

router.put('/students/:id', wrap(async (req, res) => {
  const d = studentInput(req.body);
  const r = await pool.query(
    `UPDATE students SET name=$1, father_name=$2, address=$3, phone=$4, monthly_fee=$5, photo=$6,
       roll_no = CASE WHEN class_no <> $7::smallint THEN (SELECT COALESCE(MAX(roll_no),0)+1 FROM students WHERE class_no=$7::smallint) ELSE roll_no END,
       class_no = $7::smallint
     WHERE id=$8 RETURNING id`, [d.name, d.father, d.address, d.phone, d.fee, d.photo, d.cls, id(req)]);
  if (!r.rowCount) throw bad('Student not found', 404);
  res.json((await pool.query(STUDENT_SQL + ' WHERE id=$1', [r.rows[0].id])).rows[0]);
}));

router.delete('/students/:id', wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM students WHERE id=$1', [id(req)]);   // payments, attendance, marks go too (CASCADE)
  if (!r.rowCount) throw bad('Student not found', 404);
  res.json({ ok: true });
}));

/* ---------- teachers ---------- */
function teacherInput(b) {
  const name = str(b.name, 120);
  if (!name) throw bad('Enter a name');
  return { name, subject: str(b.subject, 60), qual: str(b.qual, 120), cls: classNo(b.cls), phone: str(b.phone, 30), salary: Math.max(0, int(b.salary)) };
}

router.post('/teachers', wrap(async (req, res) => {
  const d = teacherInput(req.body);
  const r = await pool.query(
    `INSERT INTO teachers(name, subject, qualification, class_teacher_of, phone, salary) VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,
    [d.name, d.subject, d.qual, d.cls, d.phone, d.salary]);
  res.status(201).json((await pool.query(TEACHER_SQL + ' WHERE id=$1', [r.rows[0].id])).rows[0]);
}));

router.put('/teachers/:id', wrap(async (req, res) => {
  const d = teacherInput(req.body);
  const r = await pool.query(
    `UPDATE teachers SET name=$1, subject=$2, qualification=$3, class_teacher_of=$4, phone=$5, salary=$6 WHERE id=$7 RETURNING id`,
    [d.name, d.subject, d.qual, d.cls, d.phone, d.salary, id(req)]);
  if (!r.rowCount) throw bad('Teacher not found', 404);
  res.json((await pool.query(TEACHER_SQL + ' WHERE id=$1', [r.rows[0].id])).rows[0]);
}));

router.delete('/teachers/:id', wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM teachers WHERE id=$1', [id(req)]);   // timetable slots become "No teacher" (SET NULL)
  if (!r.rowCount) throw bad('Teacher not found', 404);
  res.json({ ok: true });
}));

/* ---------- other staff ---------- */
function staffInput(b) {
  const name = str(b.name, 120);
  if (!name) throw bad('Enter a name');
  return { name, role: str(b.role, 80), phone: str(b.phone, 30), salary: Math.max(0, int(b.salary)) };
}

router.post('/staff', wrap(async (req, res) => {
  const d = staffInput(req.body);
  const r = await pool.query('INSERT INTO staff(name, role, phone, salary) VALUES($1,$2,$3,$4) RETURNING id', [d.name, d.role, d.phone, d.salary]);
  res.status(201).json((await pool.query(STAFF_SQL + ' WHERE id=$1', [r.rows[0].id])).rows[0]);
}));

router.put('/staff/:id', wrap(async (req, res) => {
  const d = staffInput(req.body);
  const r = await pool.query('UPDATE staff SET name=$1, role=$2, phone=$3, salary=$4 WHERE id=$5 RETURNING id', [d.name, d.role, d.phone, d.salary, id(req)]);
  if (!r.rowCount) throw bad('Staff member not found', 404);
  res.json((await pool.query(STAFF_SQL + ' WHERE id=$1', [r.rows[0].id])).rows[0]);
}));

router.delete('/staff/:id', wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM staff WHERE id=$1', [id(req)]);
  if (!r.rowCount) throw bad('Staff member not found', 404);
  res.json({ ok: true });
}));

/* ---------- attendance ---------- */
const STATUS = ['P', 'A', 'T', 'L'];

router.put('/attendance', wrap(async (req, res) => {
  const { date, student_id, status } = req.body;
  if (!DATE_RE.test(date || '')) throw bad('Invalid date');
  if (!STATUS.includes(status)) throw bad('Invalid status');
  await pool.query(
    `INSERT INTO attendance(student_id, att_date, status) VALUES($1,$2,$3)
     ON CONFLICT (student_id, att_date) DO UPDATE SET status = EXCLUDED.status`,
    [int(student_id), date, status]);
  res.json({ ok: true });
}));

router.post('/attendance/bulk', wrap(async (req, res) => {
  const { date, student_ids, status } = req.body;
  if (!DATE_RE.test(date || '')) throw bad('Invalid date');
  if (!STATUS.includes(status)) throw bad('Invalid status');
  if (!Array.isArray(student_ids) || !student_ids.length) throw bad('No students given');
  await pool.query(
    `INSERT INTO attendance(student_id, att_date, status)
     SELECT s.id, $2::date, $3 FROM students s WHERE s.id = ANY($1::int[])
     ON CONFLICT (student_id, att_date) DO UPDATE SET status = EXCLUDED.status`,
    [student_ids.map(Number).filter(Number.isInteger), date, status]);
  res.json({ ok: true });
}));

/* ---------- fee payments ---------- */
router.post('/payments', wrap(async (req, res) => {
  const { student_id, month, amount, date } = req.body;
  if (!MONTH_RE.test(month || '')) throw bad('Invalid month');
  const amt = int(amount);
  if (amt < 1) throw bad('Enter an amount');
  const r = await pool.query(
    `INSERT INTO payments(student_id, fee_month, amount, paid_on) VALUES($1,$2,$3,COALESCE($4::date, CURRENT_DATE)) RETURNING id`,
    [int(student_id), month, amt, DATE_RE.test(date || '') ? date : null]);
  res.status(201).json((await pool.query(PAYMENT_SQL + ' WHERE id=$1', [r.rows[0].id])).rows[0]);
}));

router.delete('/payments/:id', wrap(async (req, res) => {
  const r = await pool.query('DELETE FROM payments WHERE id=$1', [id(req)]);
  if (!r.rowCount) throw bad('Payment not found', 404);
  res.json({ ok: true });
}));

/* ---------- results ---------- */
router.put('/marks', wrap(async (req, res) => {
  const { student_id, subject, marks } = req.body;
  if (!SUBJECTS.includes(subject)) throw bad('Invalid subject');
  const sid = int(student_id);
  const t = await pool.query(
    `SELECT COALESCE((SELECT total FROM class_totals WHERE class_no = s.class_no AND subject = $2), 100) AS total
     FROM students s WHERE s.id = $1`, [sid, subject]);
  if (!t.rowCount) throw bad('Student not found', 404);
  const value = marks === '' || marks == null ? null : Math.max(0, Math.min(t.rows[0].total, int(marks)));
  await pool.query(
    `INSERT INTO marks(student_id, subject, marks) VALUES($1,$2,$3)
     ON CONFLICT (student_id, subject) DO UPDATE SET marks = EXCLUDED.marks`, [sid, subject, value]);
  res.json({ marks: value == null ? '' : value });
}));

router.put('/totals', wrap(async (req, res) => {
  const { cls, subject, total } = req.body;
  const c = classNo(cls);
  if (!c) throw bad('Invalid class');
  if (!SUBJECTS.includes(subject)) throw bad('Invalid subject');
  const t = Math.max(1, int(total, 100));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO class_totals(class_no, subject, total) VALUES($1,$2,$3)
       ON CONFLICT (class_no, subject) DO UPDATE SET total = EXCLUDED.total`, [c, subject, t]);
    // keep existing marks within the new total
    await client.query(
      `UPDATE marks m SET marks = LEAST(m.marks, $3) FROM students s
       WHERE m.student_id = s.id AND s.class_no = $1 AND m.subject = $2 AND m.marks > $3`, [c, subject, t]);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
  res.json({ total: t });
}));

/* ---------- timetable ---------- */
router.put('/schedule', wrap(async (req, res) => {
  const { cls, day, period, subject, teacher_id } = req.body;
  const c = classNo(cls), d = int(day, -1), p = int(period, -1);
  if (!c || d < 0 || d > 5 || p < 0 || p > 5) throw bad('Invalid slot');
  if (!ALL_SUBJECTS.includes(subject)) throw bad('Invalid subject');
  const tid = subject === 'Free' || !int(teacher_id) ? null : int(teacher_id);
  await pool.query(
    `INSERT INTO schedule(class_no, day_idx, period_idx, subject, teacher_id) VALUES($1,$2,$3,$4,$5)
     ON CONFLICT (class_no, day_idx, period_idx) DO UPDATE SET subject = EXCLUDED.subject, teacher_id = EXCLUDED.teacher_id`,
    [c, d, p, subject, tid]);
  res.json({ ok: true });
}));

module.exports = router;
