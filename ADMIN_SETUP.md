# My Story Abroad (MSA) — Complete Website + Owner Admin Panel (Supabase Free Tier)

A **100% dependency-free, English-only** website + unified Admin Panel powered by **Supabase Free Tier** (PostgreSQL + Auth + RLS) with automatic offline `data/*.json` fallback.

**Live site safety:** Your original `..\index` folder is untouched.

---

## 1. Quick Start Locally

```powershell
cd "c:\Users\ACER\Desktop\MSA\MSA Website\Admin"
python -m http.server 8080
```
- Open **`http://localhost:8080/`** — Public **Main Website** (no admin button shown publicly).
- Type **`http://localhost:8080/dashboard/admin`** — Automatically opens **`admin/login.html`** → enters the unified **Dashboard + all 9 Admin sections** (`admin/index.html`).
  - Works on local HTTP servers & cPanel via [dashboard/admin/index.html](dashboard/admin/index.html).
  - Works on Vercel clean URLs via [vercel.json](vercel.json).

---

## 2. Connect Your Free Supabase Project (5 Minutes)

1. Go to [supabase.com](https://supabase.com/) and create a **Free** project.
2. Open **SQL Editor → New Query**, paste the entire contents of [supabase/schema.sql](supabase/schema.sql), and click **Run**.
   - This creates all 11 tables (`admins`, `events`, `destinations`, `testimonials`, `guides`, `faqs`, `services`, `team`, `hero_media`, `site_content`, `enquiries`) with strict **Row Level Security (RLS)**.
3. Open **Authentication → Users → Add User**, create your admin email + password, and copy the **User UID (UUID)**.
4. Back in **SQL Editor**, authorize that admin user:
   ```sql
   insert into public.admins (user_id, email)
   values ('YOUR-USER-UUID-HERE', 'your-admin-email@mystoryabroad.com');
   ```
5. Open **Project Settings → API**, copy your **Project URL** and **`anon` public key** (never `service_role`!), and paste them into [js/config.js](js/config.js):
   ```js
   supabase: {
     url: "https://your-project.supabase.co",
     anonKey: "eyJhbGci..."
   }
   ```
6. Refresh `http://localhost:8080/admin/login.html` — live **Admin Login** and database saving are immediately active!

---

## 3. Optional: Cloudinary Image Uploads (Max 10 MB, Images Only)

1. Create an **Unsigned Upload Preset** in Cloudinary.
2. Fill `cloudinary.cloudName` and `cloudinary.uploadPreset` in `js/config.js`.
3. Videos stay as local `testimonials/videos/*.mp4` paths, Mixkit/CDN URLs, or YouTube links.

---

## 4. What's Inside the Unified Admin Panel (10 Tabs)

1. **Dashboard** — Branded welcome hero, live counts, Quick Actions, and Readiness Checklist
2. **Events & Webinars** (`events`)
3. **Study Destinations** (`destinations` — 14 real countries)
4. **Student Video Stories** (`testimonials` — 7 real video testimonials)
5. **Guides & FAQs** (`guides`, `faqs`)
6. **Services & Team** (`services` — 9 Student + 9 Institutional, `team` — 4 Directors)
7. **Hero & Media Gallery** (`hero_media`)
8. **Banner & Site Info** (`site_content` — Banner, Hero text, About, Vision/Mission, Contact, Social)
9. **Student Enquiries Inbox** (`enquiries` — New / Contacted / Enrolled / Closed, Call/WhatsApp, CSV Export)
10. **Backup & Settings** — Full JSON Backup/Restore, individual `data/*.json` exports, connection status
