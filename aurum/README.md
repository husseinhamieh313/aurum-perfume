# AURUM — Luxury Perfume Store
### React (Vite) + Node.js + Postgres (Neon)

---

## 📁 Project Structure

```
aurum/
├── server/               ← Node.js Express API (backend)
│   ├── index.js
│   ├── db.js
│   ├── database/schema.sql ← the shop's tables
│   ├── tools/            ← moving data in, setting the admin password
│   ├── middleware/
│   └── routes/
└── client/               ← React app (frontend)
    ├── api/              ← runs the server on Vercel, at /api
    ├── public/
    └── src/
        ├── components/   ← hero (VapourStage is the smoke effect), finder, shelf, bag…
        ├── pages/        ← one file per page
        ├── lib/room.js   ← reads each bottle photo's colour for the page
        ├── styles/       ← tokens.css holds every colour, font and duration
        └── demo/         ← sample data for `npm run demo`
```

---

## 🗄️ Step 1 — Database (Neon, free)

The online shop's database is made in Vercel, as described under **Going live**. To use it from your own computer too:

1. In `server`, copy `config.example.js` to `config.js`. It is never uploaded to GitHub.
2. In the Vercel project, open **Settings → Environment Variables**, copy the value of `DATABASE_URL`, and paste it into `config.js`.

This is the live database, so changes made on your computer show in the shop.

**Bringing data from an older MySQL or XAMPP shop:** export it as SQL from phpMyAdmin or MySQL Workbench, then run

```bash
cd server
npm install
npm run move-data -- "C:\Users\you\Downloads\aurum_db.sql" --replace
npm run admin
```

`--replace` deletes what the online shop holds now, orders and accounts included. The export holds customer details, so delete it afterwards and never commit it.

---

## ⚙️ Step 2 — Backend (Node.js)

```bash
cd server
node index.js
```

Server runs on → **http://localhost:5555**

---

## 💻 Step 3 — Frontend (React)

Open a **new terminal**:

```bash
cd client
npm install
npm start
```

React app runs on → **http://localhost:3001**

**No database handy?** `npm run demo` opens the whole shop on sample data, with no server.
Sign in there as `admin@aurum.com` with any password to see the admin.

---

## 🌍 Going live (Vercel)

One Vercel project runs both the website and the server. Its **Root Directory** is `aurum/client`, with "Include source files outside of the Root Directory" left on.

1. In the Vercel project, open **Storage**, create a **Neon** database in **Washington, D.C. (iad1)** and connect it to the project. Vercel fills in `DATABASE_URL` by itself.
2. Redeploy. If the database is empty, the build creates the tables and loads the first 21 perfumes.
3. If there is no admin yet, the build log has a link for making one. It stops working as soon as an admin exists. Keep it private until then.

Remove `VITE_API_URL` if it is there. `https://your-shop/api/health` should answer `ok`.
Optional settings: `GROQ_API_KEY` for the admin's AI assistant (it uses Groq's `openai/gpt-oss-120b`; if Groq retires that model, change it in `server/routes/ai.js`), and `JWT_SECRET`, which is otherwise derived from the database password.

---

## 🔐 Admin

- Store: `http://localhost:3001`
- Admin: `http://localhost:3001/admin`, with the email and password you set with `npm run admin`

---

## ✅ Features

| Feature           | Description                                 |
|-------------------|---------------------------------------------|
| 🏪 Store          | Hero, scent finder, perfume pages, houses, contact |
| 🛒 Cart           | Persistent cart with size selection         |
| 💳 Checkout       | Sign in or create an account, then order → saved to DB |
| 🔐 Auth           | JWT login/register, admin-protected routes  |
| 📊 Admin          | Dashboard, products, scent profiles, brands, orders, users |
| ✉️ Messages       | Contact form → admin inbox with read/delete, and an email to the owner once `MAIL_KEY` is set in `client/src/lib/shop.js` |
| 💳 Payments       | Accept, announce or hide each payment method |

---

## 🛠️ Requirements

- Node.js v20.19+
- A Postgres database. The free Neon one from Vercel works.
- npm