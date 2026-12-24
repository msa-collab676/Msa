# cPanel Deployment Guide (My Story Abroad — MSA)

## 1. What Goes Through Git vs. Direct Upload

- **Commit & Push via Git (`main` branch):**
  - All `.html`, `.css`, `.js`, and `.json` files
  - Small optimized images/thumbnails (`assets/`, `about/assets/`, `destinations/assets/`, `student-services/assets/`, `events/assets/`)
  - `.cpanel.yml`, `.gitignore`, and `DEPLOYMENT.md`
- **Direct Upload via cPanel File Manager / FTP (Do NOT commit to Git):**
  - Raw/unoptimized source media (`events/resources/`)
  - Large videos exceeding GitHub limits
  - `.env` / server credentials, `.htaccess` server overrides, and `.zip` / `.sql` backups

## 2. Deploy Workflow After Merging to `main`

1. Push or merge changes into the `main` branch on GitHub (`https://github.com/msa-collab676/Msa`).
2. Log in to **cPanel** (`mystoryabroadcom`) → **Files → Git™ Version Control**.
3. Click **Manage** on the repository → open the **Pull or Deploy** tab.
4. Click **Update from Remote**, then click **Deploy HEAD Commit**.
5. In **cPanel → File Manager → `/home/mystoryabroadcom/public_html/`**:
   - Confirm `index.html` and updated folders show the latest **Last Modified** timestamp.
   - If an old `index.php` still exists in `public_html/`, rename/remove it (or add `DirectoryIndex index.html index.php` to `public_html/.htaccess`) so Apache serves `index.html`.
6. Hard-refresh the live website (`Ctrl + Shift + R` or Incognito).
