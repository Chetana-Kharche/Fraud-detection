require('dotenv').config();
console.log('Server starting');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const app = express();

// Middleware
// app.use(helmet({ contentSecurityPolicy: false }));
// app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Log all requests
app.use((req, res, next) => { console.log(req.method, req.url); next(); });

// DB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB Connected:', process.env.MONGODB_URI))
  .catch(err => console.error('❌ MongoDB Error:', err.message));

// Routes
// app.use('/api/auth', require('./routes/auth'));
app.use('/api/transactions', require('./routes/transactions'));
const { cardRouter, alertRouter } = require('./routes/cards');
app.use('/api/cards', cardRouter);
app.use('/api/alerts', alertRouter);

// Direct register route
app.all('/api/auth/register', async (req, res) => {
  console.log('Direct register route hit with method', req.method);
  console.log('JWT_SECRET:', process.env.JWT_SECRET);
  try {
    console.log('Register attempt:', req.body);
    const { name, email, password, phone, role } = req.body;
    console.log('Checking existing user');
    const User = require('./models/User');
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'Email already registered' });
    console.log('Creating user');
    const cardNumber = '4' + Math.random().toString().slice(2, 17).padEnd(15, '0');
    const user = new User({ name, email, password, phone, role: role || 'customer', cardNumber });
    console.log('Saving user');
    await user.save();
    console.log('User saved, signing token');
    const jwt = require('jsonwebtoken');
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name, email, role: user.role, cardNumber, cardStatus: user.cardStatus } });
  } catch (e) {
    console.error('Register error:', e);
    res.status(500).json({ error: e.message });
  }
});

// Seed demo data
app.post('/api/seed', async (req, res) => {
  try {
    const User = require('./models/User');
    const Transaction = require('./models/Transaction');
    const { calculateRiskScore } = require('./middleware/fraudEngine');
    const { v4: uuidv4 } = require('uuid');

    await User.deleteMany({});
    await Transaction.deleteMany({});

    const admin = new User({ name: 'Admin User', email: 'admin@fraudguard.com', password: 'admin123', role: 'admin', phone: '+1-555-0001', cardNumber: '4111111111111111' });
    await admin.save();

    const analyst = new User({ name: 'Sarah Chen', email: 'analyst@fraudguard.com', password: 'analyst123', role: 'analyst', phone: '+1-555-0002', cardNumber: '4222222222222222' });
    await analyst.save();

    const customers = [];
    const names = ['John Smith', 'Emma Davis', 'Michael Brown', 'Lisa Wilson', 'Robert Johnson'];
    for (let i = 0; i < 5; i++) {
      const u = new User({ name: names[i], email: `customer${i + 1}@example.com`, password: 'customer123', role: 'customer', phone: `+1-555-00${10 + i}`, cardNumber: `4${String(i + 1).repeat(15)}` });
      await u.save();
      customers.push(u);
    }

    const merchants = ['Amazon', 'Walmart', 'Netflix', 'Starbucks', 'Shell Gas', 'Casino Royale', 'CryptoExchange', 'ATM Withdrawal', 'Apple Store', 'Target'];
    const categories = ['retail', 'streaming', 'food', 'fuel', 'gambling', 'cryptocurrency', 'atm_withdrawal', 'electronics', 'retail'];
    const countries = ['US', 'US', 'US', 'GB', 'NG', 'RU', 'CN'];
    const locations = ['New York, NY', 'Los Angeles, CA', 'Chicago, IL', 'London, UK', 'Lagos, NG', 'Moscow, RU', 'Beijing, CN'];

    for (const customer of customers) {
      for (let j = 0; j < 20; j++) {
        const mi = Math.floor(Math.random() * merchants.length);
        const ci = Math.floor(Math.random() * countries.length);
        const amount = Math.round((Math.random() * 2000 + 10) * 100) / 100;
        const timestamp = new Date(Date.now() - Math.random() * 30 * 24 * 3600000);
        const history = [];
        const analysis = calculateRiskScore({ amount, merchant: merchants[mi], merchantCategory: categories[mi], country: countries[ci], timestamp }, history);
        await Transaction.create({ transactionId: 'TXN-' + uuidv4().slice(0, 8).toUpperCase(), userId: customer._id, cardNumber: customer.cardNumber, amount, merchant: merchants[mi], merchantCategory: categories[mi], location: locations[ci], country: countries[ci], ipAddress: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`, deviceType: ['mobile', 'web', 'pos'][Math.floor(Math.random() * 3)], timestamp, ...analysis });
      }
    }

    res.json({ message: 'Seed data created!', accounts: { admin: 'admin@fraudguard.com / admin123', analyst: 'analyst@fraudguard.com / analyst123', customer: 'customer1@example.com / customer123' } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Serve frontend
app.get('*splat', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 FraudGuard running on http://localhost:${PORT}`));
