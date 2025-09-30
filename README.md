Simply Organic Soap – Demo Backend

A lightweight Node.js/Express backend that serves the static site and exposes JSON APIs for products, events, testimonials, and collections. Includes a basic newsletter subscription endpoint that stores emails to a local file.

Prerequisites
- Node.js 18+

Install & Run
```
npm install
npm run dev
```
Then open `http://localhost:3000`.

API Endpoints
- GET `/api/health`
- GET `/api/products`
- GET `/api/events`
- GET `/api/testimonials`
- GET `/api/collections`
- GET `/api/payment-methods`
- POST `/api/payment/process` `{ paymentMethod, amount, orderId, customerInfo }`
- POST `/api/payment/verify` `{ transactionId }`
- POST `/api/subscribe` `{ email: string }`

Data is stored in `data/*.json`. Static files (`index.html`, `index.css`, images) are served from the project root.

This is a demo; no authentication or database is included.

