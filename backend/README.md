# NURÉ local backend

This backend is designed for the bundled XAMPP Apache + MariaDB installation.

- Database: `nure_store`
- Default user: `root`
- Default password: empty
- API entry: `backend/public/index.php`
- Admin URL: `http://127.0.0.1:4173/admin`
- Default admin username: `admin`
- Default admin password: `Nure@123`

## Database setup

For a new installation, import `database.sql`. Existing installations should run migrations in order; the current upgrade is `migrations/002_admin_profit_payments.sql`.

The admin API uses a secure PHP session. Product/category/customer/order reads and all management writes require login. The storefront catalog and checkout remain public. Product uploads accept JPG, PNG and WebP files up to 5 MB and are stored in `public/uploads`.

Orders save a snapshot of the product name, size, colour, selling price and cost. Payments are also stored separately, so historical profit and payment records stay accurate even if a product is later edited or deleted.

Environment variables `NURE_DB_HOST`, `NURE_DB_PORT`, `NURE_DB_NAME`, `NURE_DB_USER`, and `NURE_DB_PASS` override the local defaults.
