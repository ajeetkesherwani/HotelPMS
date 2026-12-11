# AtithiPMS — Shared Hosting Deployment Guide (cPanel / Hostinger / DirectAdmin)

Yes, **AtithiPMS** can be deployed on standard PHP shared hosting. Because Vite compiles the React + TypeScript + Tailwind frontend into static files (`public/build/`), **you do not need Node.js on your shared hosting server**.

---

## 1. Shared Hosting Requirements
Verify your hosting plan supports:
- **PHP `8.1`, `8.2`, or `8.3`** (select in cPanel → *Select PHP Version* or *MultiPHP Manager*)
- **Required PHP Extensions:** `pdo_mysql`, `mbstring`, `openssl`, `gd`, `fileinfo`, `bcmath`, `tokenizer`, `xml`, `ctype`, `zip`
- **MySQL / MariaDB** database (standard in cPanel)

---

## 2. Prepare the Production Build Locally
Run these commands on your local machine before uploading:

```bash
# 1. Build frontend assets into public/build/
npm install
npm run build

# 2. Install production-only PHP dependencies
composer install --no-dev --optimize-autoloader
```

> **Important:** Make sure `public/build/` exists locally before zipping/uploading, because `.gitignore` excludes `public/build/` from Git.

---

## 3. Create MySQL Database in cPanel
1. Open **cPanel → MySQL Databases** (or *Databases* in Hostinger/DirectAdmin).
2. Create a new database (e.g., `cpaneluser_hotelpms`).
3. Create a database user with a strong password.
4. Add the user to the database with **ALL PRIVILEGES**.

---

## 4. Upload Files & Set Document Root

### Option A: Domain Document Root Points to `/public` (Recommended)
1. Upload the project folder (including `vendor/` and `public/build/`, excluding `node_modules/` and `.git/`) to `/home/cpaneluser/hotelpms/`.
2. In **cPanel → Domains**, set the domain/subdomain **Document Root** to:
   `/home/cpaneluser/hotelpms/public`

### Option B: Locked `public_html/` Document Root
If your host forces you to serve from `public_html/`:
1. Upload the entire project **except** `public/` into `/home/cpaneluser/hotelpms_app/`.
2. Upload the **contents** of `public/` (`index.php`, `.htaccess`, `build/`, `favicon.ico`, etc.) into `/home/cpaneluser/public_html/`.
3. Edit `/home/cpaneluser/public_html/index.php` and update the 3 paths to point to `../hotelpms_app/`:
   ```php
   require __DIR__.'/../hotelpms_app/vendor/autoload.php';
   $app = require_once __DIR__.'/../hotelpms_app/bootstrap/app.php';
   ```

---

## 5. Configure Production `.env`
Create `.env` in your app root (copy from `.env.example`) and set:

```env
APP_NAME="AtithiPMS"
APP_ENV=production
APP_KEY=base64:YOUR_GENERATED_KEY_HERE
APP_DEBUG=false
APP_URL=https://yourdomain.com

LOG_CHANNEL=stack
LOG_LEVEL=error

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=cpaneluser_hotelpms
DB_USERNAME=cpaneluser_dbuser
DB_PASSWORD=your_db_password

FILESYSTEM_DISK=public
SESSION_DRIVER=file
CACHE_DRIVER=file
QUEUE_CONNECTION=sync
```

> Generate `APP_KEY` locally using `php artisan key:generate --show` and paste it into `.env`.

---

## 6. Set Permissions, Run Migrations & Link Storage

### If Your Hosting Has SSH / cPanel Terminal:
```bash
cd /home/cpaneluser/hotelpms

chmod -R 775 storage bootstrap/cache
php artisan storage:link
php artisan migrate --force
# Optional: seed demo hotel data on first install
php artisan db:seed --force

# Optimize Laravel for production
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

### If Your Hosting Does NOT Have SSH:
1. **Permissions:** In cPanel File Manager, set `storage/` and `bootstrap/cache/` permissions to `775` (or `755` if `775` causes a 500 error on suPHP).
2. **Database:** Export your migrated MySQL schema locally (`mysqldump`) or run migrations locally against a remote MySQL connection, then import the `.sql` file via **cPanel → phpMyAdmin**.
3. **Storage Symlink:** If `symlink()` is disabled, add a temporary route or cron job once:
   ```php
   // Run once via cPanel Cron Jobs:
   /usr/local/bin/php /home/cpaneluser/hotelpms/artisan storage:link
   /usr/local/bin/php /home/cpaneluser/hotelpms/artisan migrate --force
   ```
   *(Delete the cron job after it runs once.)*

---

## 7. Security & Verification Checklist
- Confirm `APP_DEBUG=false` in `.env`.
- Confirm visiting `https://yourdomain.com/.env` returns **403 Forbidden** or **404 Not Found** (never exposes `.env`).
- Confirm `https://yourdomain.com/login` loads without console errors and `public/build/manifest.json` is reachable.
- If using QR features (Room QR, Reception QR, Pre-Check-in), ensure `APP_URL` in `.env` matches your live `https://yourdomain.com` URL so generated QR codes point to the live domain.
