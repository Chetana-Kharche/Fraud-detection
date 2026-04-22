# 🛡 FraudGuard — Credit Card Fraud Detection System

A full-stack web application for real-time credit card fraud detection using Node.js, Express, MongoDB, and a machine-learning inspired scoring engine.

---

## 🚀 Quick Start

### Prerequisites
- **Node.js** v18 or higher
- **MongoDB** — Install MongoDB Community Edition  
  Download: https://www.mongodb.com/try/download/community  
  Or use **MongoDB Atlas** (cloud): https://www.mongodb.com/atlas

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Edit `.env` if needed:
```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/fraud_detection_db
JWT_SECRET=fraud_detection_super_secret_key_2024
```

For **MongoDB Atlas**, replace MONGODB_URI with your Atlas connection string:
```
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/fraud_detection_db
```

### 3. Start MongoDB
**Windows:**
```bash
net start MongoDB
# or
mongod --dbpath C:\data\db
```
**Mac:**
```bash
brew services start mongodb-community
# or
mongod --config /usr/local/etc/mongod.conf
```
**Linux:**
```bash
sudo systemctl start mongod
```

### 4. Start the App
```bash
npm start
# or for development with auto-reload:
npm install -g nodemon
npm run dev
```

### 5. Open in Browser
```
http://localhost:3000
```

### 6. Initialize Demo Data
Click **"⟳ Initialize Demo Data"** on the login screen, or visit:
```
POST http://localhost:3000/api/seed
```

---

## 🔑 Demo Accounts

| Role     | Email                        | Password    |
|----------|------------------------------|-------------|
| Admin    | admin@fraudguard.com         | admin123    |
| Analyst  | analyst@fraudguard.com       | analyst123  |
| Customer | customer1@example.com        | customer123 |

---

## 📁 Project Structure

```
fraud-detection/
├── server.js              # Express app entry point
├── .env                   # Environment variables
├── models/
│   ├── User.js            # User schema (customer/analyst/admin)
│   ├── Transaction.js     # Transaction schema with risk scoring
│   └── Alert.js           # Alert/notification schema
├── middleware/
│   ├── auth.js            # JWT authentication middleware
│   └── fraudEngine.js     # ML fraud scoring engine
├── routes/
│   ├── auth.js            # Login, register, profile
│   ├── transactions.js    # Transaction CRUD + stats
│   └── cards.js           # Card block/unblock + alerts
└── public/
    ├── index.html         # Single-page app shell
    ├── css/main.css       # Full UI stylesheet
    └── js/
        ├── api.js         # API client
        ├── components.js  # Shared UI utilities
        ├── app.js         # Router + landing/alerts/simulate pages
        └── pages/
            ├── auth.js        # Login & registration
            ├── dashboard.js   # Analyst & customer dashboards
            ├── transactions.js# Transaction history
            ├── analyst.js     # Fraud investigation dashboard
            └── reports.js     # Analytics & charts
```

---

## 🧠 Fraud Detection Engine

The ML scoring engine (`middleware/fraudEngine.js`) calculates a **risk score (0–100)** per transaction using:

| Factor                          | Score |
|---------------------------------|-------|
| Amount > $2,000                 | +15   |
| Amount > $5,000                 | +25   |
| High-risk country (NG/RU/CN)    | +20   |
| Gambling / Crypto category      | +20   |
| Transaction midnight–4am        | +15   |
| 5+ transactions in 1 hour       | +25   |
| Amount 5× above user average    | +20   |
| Transaction from new country    | +15   |
| Round amount ≥ $1,000           | +5    |

- **Score ≥ 50** → Under Review
- **Score ≥ 75** → Flagged / Fraud Alert Sent
- **Score ≥ 90** → Card Auto-Blocked

---

## 🔌 API Endpoints

| Method | Path                          | Description              |
|--------|-------------------------------|--------------------------|
| POST   | /api/auth/register            | Register new user        |
| POST   | /api/auth/login               | Login                    |
| GET    | /api/auth/me                  | Get current user         |
| POST   | /api/transactions             | Submit transaction       |
| GET    | /api/transactions/my          | Customer's transactions  |
| GET    | /api/transactions/all         | All transactions (staff) |
| GET    | /api/transactions/flagged     | Flagged only (staff)     |
| PUT    | /api/transactions/:id/review  | Review transaction       |
| GET    | /api/transactions/stats       | Analytics stats          |
| POST   | /api/cards/block              | Block card               |
| POST   | /api/cards/unblock            | Unblock card             |
| GET    | /api/cards/users              | List customers           |
| GET    | /api/alerts                   | Get alerts               |
| PUT    | /api/alerts/:id/read          | Mark alert read          |
| POST   | /api/seed                     | Seed demo data           |

---

## 🗄 MongoDB Compass

To view your data in **MongoDB Compass**:
1. Open MongoDB Compass
2. Connect to: `mongodb://localhost:27017`
3. Select database: `fraud_detection_db`
4. Collections: `users`, `transactions`, `alerts`
