-- School Manager : PostgreSQL schema
-- Safe to run more than once (uses IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS students (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(120) NOT NULL,
  father_name  VARCHAR(120) NOT NULL DEFAULT '',
  address      TEXT         NOT NULL DEFAULT '',
  class_no     SMALLINT     NOT NULL CHECK (class_no BETWEEN 1 AND 10),
  roll_no      INTEGER      NOT NULL,
  phone        VARCHAR(30)  NOT NULL DEFAULT '',
  monthly_fee  INTEGER      NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0),
  photo        TEXT         NOT NULL DEFAULT '',          -- small JPEG as a data URL
  since_month  CHAR(7)      NOT NULL,                     -- 'YYYY-MM' (first fee month)
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_students_class ON students (class_no, roll_no);

CREATE TABLE IF NOT EXISTS teachers (
  id                SERIAL PRIMARY KEY,
  name              VARCHAR(120) NOT NULL,
  subject           VARCHAR(60)  NOT NULL DEFAULT '',
  qualification     VARCHAR(120) NOT NULL DEFAULT '',
  class_teacher_of  SMALLINT     CHECK (class_teacher_of BETWEEN 1 AND 10),
  phone             VARCHAR(30)  NOT NULL DEFAULT '',
  salary            INTEGER      NOT NULL DEFAULT 0 CHECK (salary >= 0)
);

CREATE TABLE IF NOT EXISTS staff (
  id      SERIAL PRIMARY KEY,
  name    VARCHAR(120) NOT NULL,
  role    VARCHAR(80)  NOT NULL DEFAULT '',
  phone   VARCHAR(30)  NOT NULL DEFAULT '',
  salary  INTEGER      NOT NULL DEFAULT 0 CHECK (salary >= 0)
);

-- One row per student per day
CREATE TABLE IF NOT EXISTS attendance (
  student_id  INTEGER  NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  att_date    DATE     NOT NULL,
  status      CHAR(1)  NOT NULL CHECK (status IN ('P','A','T','L')),  -- Present, Absent, Late, Leave
  PRIMARY KEY (student_id, att_date)
);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance (att_date);

-- Every payment is its own row (partial payments are allowed)
CREATE TABLE IF NOT EXISTS payments (
  id          SERIAL PRIMARY KEY,
  student_id  INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  fee_month   CHAR(7) NOT NULL,                           -- 'YYYY-MM' the payment is for
  amount      INTEGER NOT NULL CHECK (amount > 0),
  paid_on     DATE    NOT NULL DEFAULT CURRENT_DATE
);
CREATE INDEX IF NOT EXISTS idx_payments_student ON payments (student_id, fee_month);

-- Marks obtained (NULL = not entered yet)
CREATE TABLE IF NOT EXISTS marks (
  student_id  INTEGER     NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject     VARCHAR(40) NOT NULL,
  marks       INTEGER     CHECK (marks >= 0),
  PRIMARY KEY (student_id, subject)
);

-- Total marks per subject for each class (default is 100 when no row exists)
CREATE TABLE IF NOT EXISTS class_totals (
  class_no  SMALLINT    NOT NULL CHECK (class_no BETWEEN 1 AND 10),
  subject   VARCHAR(40) NOT NULL,
  total     INTEGER     NOT NULL CHECK (total >= 1),
  PRIMARY KEY (class_no, subject)
);

-- Weekly timetable: day 0 = Mon ... 5 = Sat, period 0..5
CREATE TABLE IF NOT EXISTS schedule (
  class_no    SMALLINT    NOT NULL CHECK (class_no BETWEEN 1 AND 10),
  day_idx     SMALLINT    NOT NULL CHECK (day_idx BETWEEN 0 AND 5),
  period_idx  SMALLINT    NOT NULL CHECK (period_idx BETWEEN 0 AND 5),
  subject     VARCHAR(40) NOT NULL DEFAULT 'Free',
  teacher_id  INTEGER     REFERENCES teachers(id) ON DELETE SET NULL,
  PRIMARY KEY (class_no, day_idx, period_idx)
);
