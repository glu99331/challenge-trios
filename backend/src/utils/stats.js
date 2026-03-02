function mean(nums) {
  if (!Array.isArray(nums) || nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function computeStats(items) {
  const arr = Array.isArray(items) ? items : [];
  const prices = arr
    .map(x => x?.price)
    .filter(p => typeof p === 'number' && Number.isFinite(p));

  return {
    total: arr.length,
    averagePrice: mean(prices),
  };
}

module.exports = { mean, computeStats };