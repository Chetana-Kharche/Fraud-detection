const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const Transaction = require('../models/Transaction');
const Alert = require('../models/Alert');
const User = require('../models/User');
const { auth, requireRole } = require('../middleware/auth');
const { calculateRiskScore } = require('../middleware/fraudEngine');

// Submit new transaction
router.post('/', auth, async (req, res) => {
  try {
    const { amount, merchant, merchantCategory, location, country, ipAddress, deviceType } = req.body;
    const user = await User.findById(req.user._id);

    if (user.cardStatus === 'blocked') {
      return res.status(403).json({ error: 'Card is blocked. Transaction declined.' });
    }

    const history = await Transaction.find({ userId: req.user._id }).sort({ timestamp: -1 }).limit(50);
    const analysis = calculateRiskScore({ amount, merchant, merchantCategory, location, country, ipAddress, timestamp: new Date() }, history);

    const transaction = new Transaction({
      transactionId: 'TXN-' + uuidv4().slice(0, 8).toUpperCase(),
      userId: req.user._id,
      cardNumber: user.cardNumber,
      amount, merchant, merchantCategory, location, country, ipAddress, deviceType,
      ...analysis
    });
    await transaction.save();

    // Auto-block card if score >= 90
    if (analysis.riskScore >= 90) {
      user.cardStatus = 'blocked';
      await user.save();
      await Alert.create({ userId: req.user._id, transactionId: transaction._id, type: 'card_blocked', message: `Your card was automatically blocked due to critical fraud risk (score: ${analysis.riskScore}).`, severity: 'critical' });
    } else if (analysis.isFraud) {
      await Alert.create({ userId: req.user._id, transactionId: transaction._id, type: 'fraud_detected', message: `Suspicious transaction detected: $${amount} at ${merchant}. Risk score: ${analysis.riskScore}/100.`, severity: 'high' });
    } else if (analysis.riskScore >= 50) {
      await Alert.create({ userId: req.user._id, transactionId: transaction._id, type: 'high_risk', message: `Transaction flagged for review: $${amount} at ${merchant}. Risk score: ${analysis.riskScore}/100.`, severity: 'medium' });
    }

    res.json({ transaction, cardBlocked: user.cardStatus === 'blocked' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Get user's own transactions
router.get('/my', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const filter = { userId: req.user._id };
    if (status) filter.status = status;
    const transactions = await Transaction.find(filter).sort({ timestamp: -1 }).skip((page - 1) * limit).limit(+limit);
    const total = await Transaction.countDocuments(filter);
    res.json({ transactions, total, pages: Math.ceil(total / limit) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Analyst: get all flagged/review transactions
router.get('/flagged', auth, requireRole('analyst', 'admin'), async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const filter = { status: { $in: ['flagged', 'under_review'] } };
    const transactions = await Transaction.find(filter).populate('userId', 'name email cardNumber').sort({ timestamp: -1 }).skip((page - 1) * limit).limit(+limit);
    const total = await Transaction.countDocuments(filter);
    res.json({ transactions, total, pages: Math.ceil(total / limit) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Analyst: get all transactions
router.get('/all', auth, requireRole('analyst', 'admin'), async (req, res) => {
  try {
    const { page = 1, limit = 20, status, search } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) filter.$or = [{ transactionId: new RegExp(search, 'i') }, { merchant: new RegExp(search, 'i') }];
    const transactions = await Transaction.find(filter).populate('userId', 'name email').sort({ timestamp: -1 }).skip((page - 1) * limit).limit(+limit);
    const total = await Transaction.countDocuments(filter);
    res.json({ transactions, total, pages: Math.ceil(total / limit) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Analyst: review a transaction
router.put('/:id/review', auth, requireRole('analyst', 'admin'), async (req, res) => {
  try {
    const { status, analystNote } = req.body;
    const txn = await Transaction.findByIdAndUpdate(req.params.id, { status, analystNote, reviewedBy: req.user._id, reviewedAt: new Date(), isFraud: status === 'confirmed_fraud' }, { new: true });
    if (status === 'confirmed_fraud') {
      const user = await User.findById(txn.userId);
      user.cardStatus = 'blocked';
      await user.save();
      await Alert.create({ userId: txn.userId, transactionId: txn._id, type: 'card_blocked', message: `Fraud confirmed. Your card has been blocked by our fraud team.`, severity: 'critical' });
    }
    res.json(txn);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Analytics/stats
router.get('/stats', auth, requireRole('analyst', 'admin'), async (req, res) => {
  try {
    const total = await Transaction.countDocuments();
    const flagged = await Transaction.countDocuments({ status: 'flagged' });
    const confirmed = await Transaction.countDocuments({ status: 'confirmed_fraud' });
    const underReview = await Transaction.countDocuments({ status: 'under_review' });
    const totalAmount = await Transaction.aggregate([{ $group: { _id: null, sum: { $sum: '$amount' } } }]);
    const fraudAmount = await Transaction.aggregate([{ $match: { isFraud: true } }, { $group: { _id: null, sum: { $sum: '$amount' } } }]);
    const byDay = await Transaction.aggregate([
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } }, count: { $sum: 1 }, fraudCount: { $sum: { $cond: ['$isFraud', 1, 0] } }, amount: { $sum: '$amount' } } },
      { $sort: { '_id': 1 } }, { $limit: 30 }
    ]);
    const byCategory = await Transaction.aggregate([
      { $group: { _id: '$merchantCategory', count: { $sum: 1 }, fraudCount: { $sum: { $cond: ['$isFraud', 1, 0] } } } },
      { $sort: { count: -1 } }
    ]);
    res.json({ total, flagged, confirmed, underReview, totalAmount: totalAmount[0]?.sum || 0, fraudAmount: fraudAmount[0]?.sum || 0, byDay, byCategory });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
