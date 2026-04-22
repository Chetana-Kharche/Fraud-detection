const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');

console.log('Auth routes loaded');

router.post('/register', async (req, res) => {
  console.log('Register route hit');
  console.log('JWT_SECRET:', process.env.JWT_SECRET);
  try {
    console.log('Register attempt:', req.body);
    const { name, email, password, phone, role } = req.body;
    console.log('Checking existing user');
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ error: 'Email already registered' });
    console.log('Creating user');
    const cardNumber = '4' + Math.random().toString().slice(2, 17).padEnd(15, '0');
    const user = new User({ name, email, password, phone, role: role || 'customer', cardNumber });
    console.log('Saving user');
    await user.save();
    console.log('User saved, signing token');
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name, email, role: user.role, cardNumber, cardStatus: user.cardStatus } });
  } catch (e) {
    console.error('Register error:', e);
    res.status(500).json({ error: e.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    user.lastLogin = new Date();
    await user.save();
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user._id, name: user.name, email, role: user.role, cardNumber: user.cardNumber, cardStatus: user.cardStatus } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/me', auth, async (req, res) => {
  res.json(req.user);
});

module.exports = router;
