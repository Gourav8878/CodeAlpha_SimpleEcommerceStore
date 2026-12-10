# Velora Store — Full-Stack E-Commerce Web Application

A complete, responsive full-stack e-commerce website built for **Internship Task 1** using **HTML5, CSS3, Vanilla JavaScript, Node.js, Express.js, and SQLite**.

---

## 1. Project Overview

Velora Store provides a full online shopping workflow without frontend frameworks: users can browse curated lifestyle goods, search and filter by category or price, inspect product details with live inventory, manage a persistent shopping cart, register/sign in with hashed credentials, place orders using a Cash on Delivery demo checkout, and track order statuses in an authenticated order history page.

## 2. Features

- **Storefront & Product Discovery:** Responsive homepage (`public/index.html`) with editorial hero, category filter tabs, search bar, sorting (`featured`, `price_asc`, `price_desc`, `newest`), loading skeletons, and empty-filter reset state.
- **Product Details Page:** Individual product view (`public/product.html`) with gallery, stock availability, quantity selector, Add to Cart, Buy Now, and related products.
- **Shopping Cart:** Persistent `localStorage` cart (`public/js/cart.js`) synced against live SQLite pricing and stock, quantity controls, item removal, automatic subtotal/shipping/total calculation (free shipping at $100+), and empty cart state.
- **User Authentication:** Registration and login (`public/register.html`, `public/login.html`) using `bcryptjs` password hashing, `jsonwebtoken` JWT sessions stored in `httpOnly` cookies, input validation, and protected routes.
- **Checkout & Order Processing:** Validated shipping form (`public/checkout.html`), Cash on Delivery demo checkout, atomic SQLite transactions (order creation + stock decrement), unique `VEL-YYYYMMDD-XXXXXX` order IDs, confirmation receipt, and order history (`public/orders.html`) supporting `Pending`, `Processing`, and `Delivered` statuses.

## 3. Technologies Used

- **Frontend:** HTML5, CSS3 (Grid, Flexbox, custom properties), Vanilla JavaScript
- **Backend:** Node.js, Express.js, `cookie-parser`, `dotenv`, `tsx`
- **Database:** SQLite (`better-sqlite3`)
- **Security:** `bcryptjs`, `jsonwebtoken`, parameterized SQL queries, CSRF origin/header verification

## 4. Project Folder Structure

```text
velora-ecommerce/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── server.ts
├── tsconfig.json
├── public/
│   ├── index.html
│   ├── product.html
│   ├── cart.html
│   ├── checkout.html
│   ├── login.html
│   ├── register.html
│   ├── orders.html
│   ├── css/
│   │   └── styles.css
│   ├── images/
│   │   ├── product-briefcase.svg
│   │   ├── product-chronograph.svg
│   │   ├── product-desk-stand.svg
│   │   └── product-earbuds.svg
│   └── js/
│       ├── api.js
│       ├── auth.js
│       ├── cart.js
│       ├── cartPage.js
│       ├── checkout.js
│       ├── home.js
│       ├── loginPage.js
│       ├── ordersPage.js
│       ├── product.js
│       ├── registerPage.js
│       └── ui.js
└── src/
    ├── assets/images/        # Studio product photographs
    ├── config/env.ts         # Environment variable configuration
    ├── controllers/          # Auth, product, and order request handlers
    ├── database/
    │   ├── db.ts             # SQLite connection & schema initialization
    │   ├── schema.sql        # Relational SQLite tables & indexes
    │   └── seed.ts           # Sample product & demo customer seeding
    ├── middleware/           # Auth guard and error handlers
    ├── routes/               # Express route definitions
    └── utils/                # Input validators
```

## 5. Installation Instructions

```bash
git clone https://github.com/<YOUR_GITHUB_USERNAME>/velora-ecommerce.git
cd velora-ecommerce
npm install
```

## 6. Configuring Environment Variables

Copy `.env.example` to `.env` and configure a strong `JWT_SECRET`:

```bash
cp .env.example .env
```

Variables:
- `PORT` — Server port (default `3000`)
- `NODE_ENV` — `development` or `production`
- `JWT_SECRET` — Secret key used to sign JWT session tokens (required in production)
- `JWT_EXPIRES_IN` — Token expiration window (default `7d`)
- `DB_PATH` — Path to the SQLite database file (default `./database/velora.db`)

## 7. Running the Application Locally

```bash
# Optional: seed or re-seed sample data (also initializes automatically on server start)
npm run seed

# Start development server on http://localhost:3000
npm run dev

# Or run production build & start
npm run build
npm start
```

## 8. Database Structure

Defined in `src/database/schema.sql` with foreign key constraints enabled:

1. **`users`** — `id` (PK), `name`, `email` (UNIQUE), `password_hash`, `created_at`
2. **`products`** — `id` (PK), `name`, `slug` (UNIQUE), `description`, `price`, `category`, `image_url`, `stock`, `featured`, `created_at`
3. **`orders`** — `id` (PK), `order_number` (UNIQUE), `user_id` (FK -> `users.id`), `customer_name`, `customer_email`, `phone`, `shipping_address`, `city`, `state`, `postal_code`, `payment_method`, `subtotal`, `shipping_fee`, `total_amount`, `status` (`Pending` | `Processing` | `Delivered`), `created_at`
4. **`order_items`** — `id` (PK), `order_id` (FK -> `orders.id`), `product_id` (FK -> `products.id`), `product_name`, `product_image`, `quantity`, `unit_price`, `line_total`

## 9. API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check |
| `GET` | `/api/products` | Public | List products (`search`, `category`, `sort`) and categories |
| `GET` | `/api/products/:id` | Public | Fetch single product and related products |
| `POST` | `/api/auth/register` | Public | Register user with bcrypt-hashed password |
| `POST` | `/api/auth/login` | Public | Authenticate user and issue JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user |
| `POST` | `/api/orders` | Protected | Validate items, deduct stock, and create order |
| `GET` | `/api/orders` | Protected | Return orders for the signed-in user |
| `GET` | `/api/orders/:orderNumber` | Protected | Return a specific order owned by the user |

## 10. Demo Information

- **Demo Customer Account:** `demo@velorastore.com` / `Demo@1234` (seeded automatically with `Delivered` and `Processing` sample orders; click **"Fill Demo Customer Credentials"** on `/login.html`).
- **Checkout:** Uses clearly labeled **Cash on Delivery (Demo Checkout)** — no payment card required.
