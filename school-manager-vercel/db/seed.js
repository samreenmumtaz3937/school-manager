// Fills the database with demo data (50 students, 6 teachers, 5 staff, fees,
// attendance, marks and a timetable).  WARNING: it erases existing data first.
// Run:  npm run db:seed
const pool = require('../server/db');

const SUB = ['Maths', 'English', 'Urdu', 'Science'];
const ALLS = SUB.concat(['Islamiat', 'Computer', 'Drawing']);
const pad = n => String(n).padStart(2, '0');
const fmtD = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => fmtD(new Date());
const addD = (s, n) => { const d = new Date(s + 'T00:00'); d.setDate(d.getDate() + n); return fmtD(d); };
const addM = (m, n) => { const [y, mo] = m.split('-').map(Number), d = new Date(y, mo - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
const CUR = today().slice(0, 7);

const F = ['Ayesha', 'Hamza', 'Fatima', 'Bilal', 'Zainab', 'Usman', 'Maryam', 'Hassan', 'Sana', 'Ali', 'Hira', 'Daniyal', 'Areeba', 'Taha', 'Noor', 'Omar'];
const L = ['Khan', 'Ali', 'Noor', 'Ahmed', 'Iqbal', 'Raza', 'Sheikh', 'Javed', 'Malik', 'Hussain', 'Tariq', 'Shah', 'Butt', 'Qureshi'];
const FA = ['Muhammad', 'Abdul', 'Tariq', 'Imran', 'Shahid', 'Naveed'];

const TEACHERS = [
  ['Mr. Asif Mehmood', 'Maths', 'M.Sc Maths', 5, 45000],
  ['Ms. Rabia Anwar', 'English', 'MA English', 3, 42000],
  ['Mr. Kamran Yousaf', 'Urdu', 'MA Urdu', 7, 40000],
  ['Ms. Saima Farooq', 'Science', 'M.Sc Physics', 9, 46000],
  ['Mr. Imtiaz Hussain', 'Islamiat', 'MA Islamiyat', 10, 38000],
  ['Ms. Nida Akram', 'Computer', 'BS Computer Science', 1, 41000]
];
const STAFF = [
  ['Mr. Rafiq Ahmed', 'Principal', 90000], ['Ms. Shazia Bibi', 'Accountant', 48000],
  ['Ms. Farzana Kausar', 'Clerk', 32000], ['Mr. Aslam Khan', 'Peon', 24000],
  ['Mr. Nadeem Abbas', 'Security guard', 26000]
];

(async () => {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    await c.query('TRUNCATE students, teachers, staff, class_totals, schedule RESTART IDENTITY CASCADE');

    // Teachers + staff
    const teachers = [];
    for (let i = 0; i < TEACHERS.length; i++) {
      const t = TEACHERS[i];
      const r = await c.query(
        'INSERT INTO teachers(name,subject,qualification,class_teacher_of,phone,salary) VALUES($1,$2,$3,$4,$5,$6) RETURNING id',
        [t[0], t[1], t[2], t[3], '0301-55501' + pad(i), t[4]]);
      teachers.push({ id: r.rows[0].id, subject: t[1] });
    }
    for (let i = 0; i < STAFF.length; i++) {
      const s = STAFF[i];
      await c.query('INSERT INTO staff(name,role,phone,salary) VALUES($1,$2,$3,$4)', [s[0], s[1], '0302-77701' + pad(i), s[2]]);
    }

    // Students (5 per class) + marks, fees, attendance
    for (let ci = 0; ci < 10; ci++) {
      for (let r = 1; r <= 5; r++) {
        const k = ci * 5 + r, ln = L[(k * 3 + ci) % L.length], fee = 1500 + ci * 250;
        const ins = await c.query(
          `INSERT INTO students(name,father_name,address,class_no,roll_no,phone,monthly_fee,since_month)
           VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
          [F[(k * 5 + ci) % F.length] + ' ' + ln, FA[k % 6] + ' ' + ln,
           'House ' + (10 + k * 3) + ', Street ' + (1 + k % 9) + ', Block ' + 'ABCD'[k % 4],
           ci + 1, r, '0300-12345' + pad(k), fee, addM(CUR, -3)]);
        const id = ins.rows[0].id;

        for (let j = 0; j < SUB.length; j++)
          await c.query('INSERT INTO marks(student_id,subject,marks) VALUES($1,$2,$3)', [id, SUB[j], 35 + (k * 37 + j * 23 + k * k) % 64]);

        for (const o of [-3, -2, -1])
          await c.query('INSERT INTO payments(student_id,fee_month,amount,paid_on) VALUES($1,$2,$3,$4)', [id, addM(CUR, o), fee, addM(CUR, o) + '-05']);
        if (k % 3 === 1) await c.query('INSERT INTO payments(student_id,fee_month,amount,paid_on) VALUES($1,$2,$3,$4)', [id, CUR, fee, today()]);
        if (k % 3 === 2) await c.query('INSERT INTO payments(student_id,fee_month,amount,paid_on) VALUES($1,$2,$3,$4)', [id, CUR, Math.round(fee / 2), today()]);

        for (let o = 1; o <= 7; o++) {
          const d = addD(today(), -o);
          if (new Date(d + 'T00:00').getDay() === 0) continue; // no school on Sunday
          const st = (k * 7 + o * 3) % 11 === 0 ? 'A' : (k * 5 + o) % 13 === 0 ? 'T' : 'P';
          await c.query('INSERT INTO attendance(student_id,att_date,status) VALUES($1,$2,$3)', [id, d, st]);
        }
      }
    }

    // Timetable (a teacher is never booked in two classes at the same time)
    const used = {};
    for (let cls = 1; cls <= 10; cls++) {
      for (let di = 0; di < 6; di++) {
        for (let pi = 0; pi < 6; pi++) {
          const sub = ALLS[(di * 2 + pi * 3 + cls) % ALLS.length];
          const t = teachers.find(x => x.subject === sub);
          let tid = null;
          if (t && !used[di + '-' + pi + '-' + t.id]) { used[di + '-' + pi + '-' + t.id] = 1; tid = t.id; }
          await c.query('INSERT INTO schedule(class_no,day_idx,period_idx,subject,teacher_id) VALUES($1,$2,$3,$4,$5)', [cls, di, pi, sub, tid]);
        }
      }
    }

    await c.query('COMMIT');
    console.log('Demo data added: 50 students, 6 teachers, 5 staff.');
  } catch (e) {
    await c.query('ROLLBACK');
    console.error('Seeding failed:', e.message);
    process.exitCode = 1;
  } finally {
    c.release();
    await pool.end();
  }
})();
