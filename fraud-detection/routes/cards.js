const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Alert = require('../models/Alert');
const { auth, requireRole } = require('../middleware/auth');

// Block card
router.post('/block', auth, async (req, res) => {
  try {
    const { userId, reason } = req.body;
    const targetId = req.user.role === 'customer' ? req.user._id : userId;
    const user = await User.findByIdAndUpdate(targetId, { cardStatus: 'blocked' }, { new: true });
    await Alert.create({ userId: targetId, type: 'card_blocked', message: reason || 'Your card has been blocked.', severity: 'high' });
    res.json({ message: 'Card blocked', user });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Unblock card
router.post('/unblock', auth, requireRole('analyst', 'admin'), async (req, res) => {
  try {
    const { userId, reason } = req.body;
    const user = await User.findByIdAndUpdate(userId, { cardStatus: 'active' }, { new: true });
    await Alert.create({ userId, type: 'card_unblocked', message: reason || 'Your card has been unblocked.', severity: 'low' });
    res.json({ message: 'Card unblocked', user });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Get all users (analyst/admin)
router.get('/users', auth, requireRole('analyst', 'admin'), async (req, res) => {
  try {
    const users = await User.find({ role: 'customer' }).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;

// ALERTS ROUTER
const alertRouter = express.Router();

alertRouter.get('/', auth, async (req, res) => {
  try {
    const filter = req.user.role === 'customer' ? { userId: req.user._id } : {};
    const alerts = await Alert.find(filter).populate('transactionId', 'transactionId amount merchant').sort({ createdAt: -1 }).limit(50);
    const unread = await Alert.countDocuments({ ...filter, isRead: false });
    res.json({ alerts, unread });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

alertRouter.put('/:id/read', auth, async (req, res) => {
  try {
    await Alert.findByIdAndUpdate(req.params.id, { isRead: true });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

alertRouter.put('/read-all', auth, async (req, res) => {
  try {
    await Alert.updateMany({ userId: req.user._id }, { isRead: true });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = { cardRouter: router, alertRouter };
