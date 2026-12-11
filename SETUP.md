# AtithiPMS — Setup Guide (Another System)

This guide explains how to set up and run **AtithiPMS** (Laravel 10 + Inertia.js + React + TypeScript + Tailwind CSS) on a fresh machine.

---

## 1. Prerequisites
Ensure the following tools are installed:
- **PHP** `>= 8.1` (with `pdo_sqlite` / `pdo_mysql`, `mbstring`, `openssl`, `gd`, `fileinfo`, `bcmath`, `zip` extensions)
- **Composer** `>= 2.x`
- **Node.js** `>= 18.x` & **npm**
- **Git**

---

## 2. Clone the Repository
```bash
git clone https://github.com/ajeetkesherwani/HotelPMS.git
cd HotelPMS
```

---

## 3. Install Backend & Frontend Dependencies
```bash
composer install
npm install
```

> **Note (PHP 8.1 + Composer 2.10+):** The repository's `composer.json` already includes `"audit": { "block-insecure": false }` for Laravel 10 compatibility on PHP 8.1.

---

## 4. Environment Configuration
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example .env`)*

2. Generate the application key:
   ```bash
   php artisan key:generate
   ```

3. Configure your database in `.env`:

   **Option A: SQLite (Zero-Config, Recommended for Quick Setup)**
   Update `.env`:
   ```env
   APP_NAME="AtithiPMS"
   APP_URL=http://127.0.0.1:8000

   DB_CONNECTION=sqlite
   DB_FOREIGN_KEYS=true
   ```
   Create the empty SQLite database file:
   ```bash
   # Linux / macOS
   touch database/database.sqlite

   # Windows PowerShell
   New-Item -ItemType File -Path database/database.sqlite -Force
   ```

   **Option B: MySQL / PostgreSQL**
   Update `.env` with your database host, port, database name, username, and password:
   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=hotel_pms
   DB_USERNAME=root
   DB_PASSWORD=
   ```

---

## 5. Storage Link, Migrations & Seed Data
Link public storage (for hotel logos and guest ID uploads), run migrations, and seed sample Indian hotel data:
```bash
php artisan storage:link
php artisan migrate --seed
```

---

## 6. Build Frontend Assets
For production / standard serving:
```bash
npm run build
```
*(Or run `npm run dev` in a separate terminal if actively developing.)*

---

## 7. Run the Application
Start the Laravel server:
```bash
php artisan serve
```
Open **http://127.0.0.1:8000** in your browser.

---

## 8. Demo Login Credentials
Use these seeded accounts on `/login` (password for all is `password`):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Owner / Super Admin** | `owner@rajwadahotels.in` | `password` |
| **Front Desk** | `desk@rajwadahotels.in` | `password` |
| **Housekeeping & Room Service** | `hk@rajwadahotels.in` | `password` |

---

## 9. Running Tests
`phpunit.xml` is configured to use an in-memory SQLite database (`:memory:`), so running tests will not overwrite your local `database/database.sqlite`.
```bash
php artisan test
```
