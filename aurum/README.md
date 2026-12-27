# AURUM — Luxury Perfume Store
### React (Vite) + Node.js + TiDB Cloud (MySQL)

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

## 🗄️ Step 1 — Database (TiDB Cloud, free)

**Starting fresh on Windows?** Run `npm install` in `server`, copy `config.example.js` to `config.js`, create the cluster in step 1, then double-click `Connect TiDB.cmd` in this folder. It does the rest.

1. Sign in at https://tidbcloud.com (a GitHub or Google account works) and create a **Starter** cluster. For the region pick **AWS, N. Virginia (us-east-1)**, which is next to Vercel's default.
2. Press **Connect**, then **Generate Password**, and keep that window open.
3. In `server`, copy `config.example.js` to `config.js` and fill in the host, user and password from that window. `config.js` is never uploaded to GitHub.
4. In phpMyAdmin, open `aurum_db`, choose **Export**, and save it as SQL.
5. Bring the data over and choose an admin password:

```bash
cd server
npm install
npm run move-data -- "C:\Users\you\Downloads\aurum_db.sql"
npm run admin
```

No old data to bring? Skip the export and start with the first 21 perfumes: `npm run move-data -- database/perfumes.sql`

Do not import the phpMyAdmin file on tidbcloud.com. TiDB cannot run the way phpMyAdmin writes its tables; `move-data` makes them itself.
Delete the export when you are done, since it holds customer details, and never commit it.

To look at the data, use the SQL editor on tidbcloud.com, MySQL Workbench or DBeaver.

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

1. In Vercel, add the [TiDB Cloud integration](https://vercel.com/marketplace/tidb-cloud) to the project and pick your cluster and the **General** framework. It fills in the database settings by itself.
2. Redeploy. If the database is empty, the build creates the tables and loads the first 21 perfumes.
3. If there is no admin yet, the build log ends with a link for making one. It stops working as soon as an admin exists. Keep it private until then.

Remove `VITE_API_URL` if it is there. `https://your-shop/api/health` should answer `ok`.

Without the integration, add `DB_HOST`, `DB_PORT`, `DB_USER` and `DB_PASS` yourself under **Settings → Environment Variables**. Optional: `GROQ_API_KEY` for the admin's AI assistant, and `JWT_SECRET`, which is otherwise derived from the database password.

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
| 💳 Checkout       | Full checkout → saved to DB as order        |
| 🔐 Auth           | JWT login/register, admin-protected routes  |
| 📊 Admin          | Dashboard, products, brands, orders, users  |
| ✉️ Messages       | Contact form → admin inbox with read/delete |
| 💳 Payments       | Toggle payment methods on/off from admin    |

---

## 🛠️ Requirements

- Node.js v20.19+
- A free TiDB Cloud cluster
- npm