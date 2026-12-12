# School Manager

A school management system: students, teachers, staff, attendance, fees, results and timetable.

| Layer      | Technology                                   |
|------------|----------------------------------------------|
| Front end  | HTML, CSS, JavaScript (no framework)         |
| Back end   | Node.js + Express (JavaScript)               |
| Database   | PostgreSQL                                   |

A browser page cannot talk to PostgreSQL directly, so a small Node.js server sits in the middle:
**Browser → Express API → PostgreSQL**.

## Folder structure

```
school-manager/
├── package.json            project info + npm scripts
├── .env.example            copy to .env and edit (database login)
├── db/
│   ├── schema.sql          all tables (students, teachers, staff, attendance, payments, marks, class_totals, schedule)
│   ├── setup.js            creates the tables      (npm run db:setup)
│   └── seed.js             adds demo data          (npm run db:seed)
├── server/
│   ├── index.js            starts the web server
│   ├── db.js               PostgreSQL connection
│   └── routes/api.js       all API routes (/api/...)
└── public/                 everything the browser loads
    ├── index.html
    ├── css/style.css
    └── js/
        ├── config.js       constants + helper functions
        ├── api.js          fetch() wrapper for the API
        ├── core.js         state, navigation, dialogs
        ├── dashboard.js  students.js  people.js (teachers + staff)
        ├── attendance.js  fees.js  results.js  schedule.js
        └── app.js          starts the app
```

## How to run

1. Install **Node.js** (v18 or newer) and **PostgreSQL**.
2. Create the database (in `psql` or pgAdmin):
   ```sql
   CREATE DATABASE school_manager;
   ```
3. In this folder, copy `.env.example` to `.env` and put your PostgreSQL password in `DATABASE_URL`.
4. Install and set up:
   ```bash
   npm install
   npm run db:setup     # creates the tables
   npm run db:seed      # optional: demo data (erases existing data!)
   npm start
   ```
5. Open **http://localhost:3000**

Skip `npm run db:seed` if you want to start with an empty school.

## Notes

- There is **no login** yet. Run it on your own computer or school network only. Add authentication before putting it on the internet.
- Student photos are stored in the database as small compressed images (max about 160 px).
- Deleting a student also deletes their payments, attendance and marks. Deleting a teacher leaves their timetable slots as "No teacher".
- The app loads all records when the page opens. That is fine for a school of a few hundred students; for much larger data, add paging to `/api/bootstrap`.

## API (all JSON)

| Method | Route | Purpose |
|--------|-------|---------|
| GET | /api/bootstrap | load everything |
| POST / PUT / DELETE | /api/students, /api/students/:id | student records |
| POST / PUT / DELETE | /api/teachers, /api/teachers/:id | teachers |
| POST / PUT / DELETE | /api/staff, /api/staff/:id | other staff |
| PUT | /api/attendance | mark one student |
| POST | /api/attendance/bulk | mark a whole class |
| POST / DELETE | /api/payments, /api/payments/:id | fee payments |
| PUT | /api/marks | marks of one student in one subject |
| PUT | /api/totals | total marks of a subject for a class |
| PUT | /api/schedule | change one timetable period |
