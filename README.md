[README-Backend.md](https://github.com/user-attachments/files/36384200/README-Backend.md)
# ⚙️ WedPlan Server — Wedding Platform API

<p align="center">
  <strong>The API powering the WedPlan wedding planning experience.</strong><br/>
  A role-aware REST backend for wedding services, bookings, vendor workflows, administration, and payment verification.
</p>

<p align="center">
  <a href="https://wed-plan-snowy.vercel.app">🌐 Live Application</a> ·
  <a href="https://github.com/fuyad254/Wed_Plan">💻 Frontend Repository</a> ·
  <a href="https://github.com/fuyad254/Wed_Plan_Server">⚙️ Backend Repository</a>
</p>

---

## 💍 About the API

**WedPlan Server** is the backend service for [WedPlan](https://wed-plan-snowy.vercel.app), a wedding service discovery and planning platform.

It provides REST endpoints for customers, vendors, and administrators. MongoDB stores application data, session tokens are used to protect private routes, and Stripe checkout sessions are verified server-side before a premium subscription is activated.

## ✨ Core Capabilities

### 🔎 Service Discovery
- List approved, active, and available services.
- Filter services by category and location.
- Search by service name, vendor name, and description.
- Retrieve the latest six services for homepage display.
- Retrieve service details and vendor service counts.

### 📅 Customer Booking
- Create booking requests as an authenticated customer.
- Retrieve a customer's bookings.
- Retrieve customer dashboard booking statistics.
- Cancel a booking through the customer booking endpoint.

### 🧑‍💼 Vendor Workspace
- Create and manage vendor service listings.
- View vendor-owned services and booking requests.
- Update service details.
- Update booking request statuses.
- Retrieve vendor dashboard metrics, including service counts and subscription plan.

### 🛡️ Administration
- Retrieve all services and registered users.
- Update service moderation information.
- Update user account status.
- Delete service listings.
- View transaction records and platform overview metrics.

### 💳 Stripe Payment Verification
- Retrieve and verify a Stripe Checkout Session.
- Confirm that checkout is complete and payment is paid.
- Prevent a session from being recorded more than once.
- Store verified payment details in MongoDB.
- Upgrade the related user to the `premium` subscription plan after successful verification.

## 🧰 Tech Stack

| Area | Technologies |
| --- | --- |
| Runtime | Node.js (ES modules) |
| API | Express 5 |
| Database | MongoDB |
| Payments | Stripe |
| Middleware | CORS, dotenv |
| Development | Nodemon |

## 🗃️ Database Collections

The server connects to MongoDB and uses the following collections:

| Collection | Purpose |
| --- | --- |
| `services` | Wedding service listings |
| `booking` | Customer booking requests |
| `user` | User accounts and roles |
| `session` | Authentication sessions |
| `payments` | Verified payment records |

The database name configured in the current server source is `wed_paln`.

## 🔐 Authentication & Authorization

Protected routes use the `Authorization: Bearer <token>` header.

The token middleware:
1. Reads the bearer token from the request header.
2. Finds the matching session in MongoDB.
3. Loads the associated user.
4. Attaches the authenticated user to the request.

Role middleware restricts selected endpoints to:
- `customer`
- `vendor`
- `admin`

Requests without a valid session are rejected. Requests from users without the required role are forbidden.

## 📡 API Reference

Base URL for local development: `http://localhost:5000`

### Public endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/` | Basic server health response |
| GET | `/api/services` | List approved and available services; supports `category`, `location`, and `search` query parameters |
| GET | `/api/services/letest` | Get the latest six approved services |
| GET | `/api/services/count/:id` | Count services for a vendor |

### Customer endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/customar/booking` | Customer | Create a booking request |
| GET | `/api/customer/bookings/:id` | Customer | Get customer bookings |
| GET | `/api/customer/overview/:id` | Customer | Get booking overview counts |
| DELETE | `/api/customer/booking/:id` | Customer | Delete a booking |

### Vendor endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/add-service` | Vendor | Create a service listing |
| GET | `/api/vendor/services/:id` | Vendor | Get vendor services |
| GET | `/api/vendor/booking-request/:id` | Vendor | Get vendor booking requests |
| GET | `/api/vendor/overview/:id` | Vendor | Get vendor dashboard metrics |
| PATCH | `/api/vendor/services/:id` | Vendor | Update a service |
| PATCH | `/api/vendor/booking-status/:id` | Vendor | Update a booking status |
| DELETE | `/api/vendor/services/:id` | Vendor | Delete a service |

### Administrator endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/admin/services` | Admin | Get all services |
| GET | `/api/admin/users` | Admin | Get all users |
| GET | `/api/admin/transactions` | Admin | Get payment records |
| GET | `/api/admin/overview` | Admin | Get platform overview metrics |
| PATCH | `/api/admin/services/:id` | Admin | Update service data/status |
| PATCH | `/api/admin/users/:id` | Admin | Update user data/status |
| DELETE | `/api/admin/services/:id` | Admin | Delete a service |

### Payment endpoint

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/payment/checkout-verify` | Vendor | Verify a Stripe checkout session and activate premium status |

> **Note:** Endpoint paths and role restrictions above reflect the current server implementation. The existing route spelling `/api/services/letest` and `/api/customar/booking` is intentionally documented as implemented.

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/fuyad254/Wed_Plan_Server.git
cd Wed_Plan_Server
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
MONGODB_URI=your_mongodb_connection_string
STRIPE_SECRET_KEY=your_stripe_secret_key
```

- `MONGODB_URI`: MongoDB connection string.
- `STRIPE_SECRET_KEY`: Stripe secret API key used for Checkout Session verification.

Never commit your real `.env` file or expose secret keys in frontend code.

### 4. Start the API

The current `package.json` does not define a start or development script. You can run the server directly:

```bash
node index.js
```

For development with automatic restarts:

```bash
npx nodemon index.js
```

The API listens on port **5000**.

## 🔗 Related Links

- **Live application:** https://wed-plan-snowy.vercel.app
- **Frontend repository:** https://github.com/fuyad254/Wed_Plan
- **Backend repository:** https://github.com/fuyad254/Wed_Plan_Server

## 📝 Implementation Notes

- MongoDB connection is established when the server starts.
- The API currently enables CORS and JSON request parsing.
- MongoDB document identifiers are handled with `ObjectId`.
- Stripe payment verification checks the Checkout Session status and payment status before saving a payment record.
- Private endpoints expect a valid session token and the required user role.

## 👨‍💻 Project

Built by **Fuyad** as the backend for WedPlan.

---

<p align="center">
  Powering better wedding planning, one request at a time. 💍
</p>
