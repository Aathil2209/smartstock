# SmartStock

Inventory and sales management for small businesses. MERN stack (MongoDB, Express, React + Vite, Node).

## Features

- Sign in and account registration
- Password hashing with bcrypt
- Signed JWT authentication (7-day expiry)
- Protected product and sales APIs
- User-scoped products and sales data
- Existing Dashboard, Products, Inventory, Sales and Reports pages preserved
- AI shopping assistant with budget-based product recommendations and product cards
- Compare up to four suggested products by category, current selling price and stock
- Add one or all recommended products to the cart after customer confirmation
- Cart-aware offer suggestions and checkout navigation
- Recent purchase-record assistance (delivery tracking status is not available)

## First-time setup

### 1. Configure MongoDB and secrets

Copy `server/.env.example` to `server/.env`, then fill in your MongoDB connection string and a long random `JWT_SECRET`.

```bash
cd server
npm install
npm run dev
```

The backend starts on `http://localhost:5000`.

### 2. Start the frontend

In a second terminal, from the project root:

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Choose **Create account** for the first account, or sign in with an existing account.

## AI shopping assistant

The customer-facing Shop page includes a floating AI assistant. It can recommend in-stock products, show product cards, compare selected products, help with the cart and explain configured discount codes. Customers choose the visible Add to cart / Compare / Checkout controls; the assistant does not place orders or complete payments by itself. The backend validates stock, prices and discount codes.

To enable Claude responses, add your Anthropic API key to `server/.env` as `ANTHROPIC_API_KEY=...`. If no key is configured, the built-in rule-based assistant still supports basic product discovery, budget suggestions, comparisons, offers, cart totals and recent purchase records. Never share or commit `server/.env`.

## Notes

- The first account created claims existing unassigned products and sales so the current demo inventory is preserved. New accounts have separate inventory and sales.
- Each account's product and sales API requests require a valid bearer token.
- Never commit `server/.env`. If a database password was ever shared or uploaded, rotate it in MongoDB Atlas and update the local environment file.
- For production, use HTTPS and set `CLIENT_ORIGIN` to the deployed frontend origin.

## Project structure

```
src/
  App.jsx
  context/auth.jsx
  pages/AuthPage.jsx
  services/inventoryService.js
  pages/                  Dashboard, Products, Inventory, Sales, Reports
  components/             sidebar, topbar, charts, tables, etc.
server/
  models/User.js
  middleware/requireAuth.js
  routes/authRoutes.js
  routes/productRoutes.js
  routes/saleRoutes.js
```
