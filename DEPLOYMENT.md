# cPanel Deployment Guide (My Story Abroad — MSA)

## 1. What Goes Through Git vs. Direct Upload

- **Commit & Push via Git (`main` branch):**
  - All `.html`, `.php`, `.css`, `.js`, and `.json` files (including `book-appointment.html`, `cancel.php`, and `api/*.php`)
  - Small optimized images/thumbnails (`assets/`, `about/assets/`, `destinations/assets/`, `student-services/assets/`, `events/assets/`)
  - `.cpanel.yml`, `.gitignore`, and `DEPLOYMENT.md`
- **Direct Upload / Server-Only (Do NOT commit to Git):**
  - `api/data/meetings.sqlite` (auto-created on cPanel, protected by `api/data/.htaccess`)
  - `api/config.local.php` (optional SMTP credentials on server)
  - Raw/unoptimized source media (`events/resources/`)
  - `.env`, `.htaccess` server overrides, and `.zip` / `.sql` backups

## 2. Deploy Workflow After Merging to `main`

1. Push or merge changes into the `main` branch on GitHub (`https://github.com/msa-collab676/Msa`).
2. Log in to **cPanel** (`mystoryabroadcom`) → **Files → Git™ Version Control**.
3. Click **Manage** on the repository → open the **Pull or Deploy** tab.
4. Click **Update from Remote**, then click **Deploy HEAD Commit**.
5. Hard-refresh the live website (`Ctrl + Shift + R` or Incognito).

## 3. One-Time Setup for Automated Meeting Reminders (cPanel Cron Job)

1. In **cPanel → Advanced → Cron Jobs**, add a new cron job running **Every 5 Minutes** (`*/5 * * * *`):
   ```bash
   /usr/local/bin/php -q /home/mystoryabroadcom/public_html/api/send-reminders.php
   ```
   *(This sends both the **1-day-before** and **30-minute-before** reminders to both the attendee and `connect@mystoryabroad.com`.)*
2. *(Optional for best email deliverability)* Create `/home/mystoryabroadcom/public_html/api/config.local.php` with your cPanel mailbox SMTP credentials:
   ```php
   <?php
   define('MSA_SMTP_HOST', 'mail.mystoryabroad.com');
   define('MSA_SMTP_PORT', 465);
   define('MSA_SMTP_SECURE', 'ssl');
   define('MSA_SMTP_USER', 'connect@mystoryabroad.com');
   define('MSA_SMTP_PASS', 'YOUR_MAILBOX_PASSWORD');
   ```
