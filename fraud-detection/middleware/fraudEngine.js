// ML-inspired fraud detection engine using rule-based heuristics + scoring
const HIGH_RISK_COUNTRIES = ['NG', 'RU', 'CN', 'PK', 'ID', 'VN'];
const HIGH_RISK_CATEGORIES = ['gambling', 'cryptocurrency', 'wire_transfer', 'atm_withdrawal'];
const SUSPICIOUS_HOURS = [0, 1, 2, 3, 4]; // midnight to 4am

function calculateRiskScore(transaction, userHistory = []) {
  let score = 0;
  const factors = [];

  // 1. Amount-based scoring
  if (transaction.amount > 5000) { score += 25; factors.push('Very high transaction amount'); }
  else if (transaction.amount > 2000) { score += 15; factors.push('High transaction amount'); }
  else if (transaction.amount > 1000) { score += 8; factors.push('Above average amount'); }

  // 2. Time-based anomaly
  const hour = new Date(transaction.timestamp).getHours();
  if (SUSPICIOUS_HOURS.includes(hour)) { score += 15; factors.push('Transaction at unusual hour'); }

  // 3. Geographic risk
  if (HIGH_RISK_COUNTRIES.includes(transaction.country)) { score += 20; factors.push('High-risk country'); }

  // 4. Merchant category risk
  if (HIGH_RISK_CATEGORIES.includes(transaction.merchantCategory)) { score += 20; factors.push('High-risk merchant category'); }

  // 5. Velocity check (multiple transactions in short time)
  if (userHistory.length > 0) {
    const recentTxns = userHistory.filter(t => {
      const diff = new Date(transaction.timestamp) - new Date(t.timestamp);
      return diff < 3600000; // within 1 hour
    });
    if (recentTxns.length >= 5) { score += 25; factors.push('Unusual velocity — 5+ txns in 1 hour'); }
    else if (recentTxns.length >= 3) { score += 15; factors.push('Multiple transactions in short period'); }

    // 6. Amount deviation (way above user's average)
    const avgAmount = userHistory.reduce((s, t) => s + t.amount, 0) / userHistory.length;
    if (transaction.amount > avgAmount * 5) { score += 20; factors.push('Amount significantly above user average'); }
    else if (transaction.amount > avgAmount * 3) { score += 10; factors.push('Amount above user average'); }

    // 7. New location anomaly
    const knownLocations = [...new Set(userHistory.map(t => t.country))];
    if (knownLocations.length > 0 && !knownLocations.includes(transaction.country)) {
      score += 15; factors.push('Transaction from new country');
    }

    // 8. Rapid successive large amounts
    const largeRecent = recentTxns.filter(t => t.amount > 500);
    if (largeRecent.length >= 2) { score += 10; factors.push('Multiple large transactions recently'); }
  }

  // 9. Round number heuristic (fraudsters often use round amounts)
  if (transaction.amount % 1000 === 0 && transaction.amount >= 1000) {
    score += 5; factors.push('Suspicious round amount');
  }

  score = Math.min(score, 100);

  let status = 'approved';
  if (score >= 75) status = 'flagged';
  else if (score >= 50) status = 'under_review';

  return { riskScore: score, riskFactors: factors, status, isFraud: score >= 75 };
}

module.exports = { calculateRiskScore };
