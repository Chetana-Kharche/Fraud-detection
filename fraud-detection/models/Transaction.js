const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  transactionId: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  cardNumber: { type: String, required: true },
  amount: { type: Number, required: true },
  merchant: { type: String, required: true },
  merchantCategory: { type: String },
  location: { type: String },
  country: { type: String },
  ipAddress: { type: String },
  deviceType: { type: String },
  timestamp: { type: Date, default: Date.now },
  status: { type: String, enum: ['approved', 'declined', 'flagged', 'under_review', 'confirmed_fraud'], default: 'approved' },
  riskScore: { type: Number, default: 0, min: 0, max: 100 },
  riskFactors: [{ type: String }],
  isFraud: { type: Boolean, default: false },
  analystNote: { type: String },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date },
  alertSent: { type: Boolean, default: false }
});

module.exports = mongoose.model('Transaction', transactionSchema);
