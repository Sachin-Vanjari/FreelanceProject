export const formatCurrencyINR = (value) => {
  const amount = Number(value || 0);
  return amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/**
 * INR string for jsPDF Helvetica output: avoid ₹ (often missing/wrong glyphs → stray marks).
 * Uses ASCII Rupees abbreviation + Indian-style grouping.
 */
export const formatIndianRupeesPdf = (value) => {
  const n = Number(value || 0);
  const [intDigits, frac] = Number.isFinite(n) ? n.toFixed(2).split('.') : ['0', '00'];

  const grouped = () => {
    if (intDigits.length <= 3) return intDigits;
    const last3 = intDigits.slice(-3);
    let rest = intDigits.slice(0, -3);
    const segments = [];
    while (rest.length > 2) {
      segments.unshift(rest.slice(-2));
      rest = rest.slice(0, -2);
    }
    if (rest) segments.unshift(rest);
    return [...segments, last3].join(',');
  };

  return `Rs. ${grouped()}.${frac}`;
};

export const getMembershipMeta = (endDate, now = new Date()) => {
  if (!endDate) {
    return {
      daysLeft: null,
      status: 'Unknown',
      countdownLabel: 'N/A',
      tone: 'neutral',
    };
  }

  const currentDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const expiryDay = new Date(new Date(endDate).getFullYear(), new Date(endDate).getMonth(), new Date(endDate).getDate());
  const daysLeft = Math.ceil((expiryDay - currentDay) / (1000 * 60 * 60 * 24));

  if (daysLeft <= 0) {
    return {
      daysLeft,
      status: 'Expired',
      countdownLabel: 'Expired',
      tone: 'danger',
    };
  }

  if (daysLeft <= 14) {
    return {
      daysLeft,
      status: 'Expiring Soon',
      countdownLabel: `${daysLeft} Day${daysLeft === 1 ? '' : 's'} Left`,
      tone: 'warning',
    };
  }

  return {
    daysLeft,
    status: 'Active',
    countdownLabel: `${daysLeft} Days Left`,
    tone: 'success',
  };
};
