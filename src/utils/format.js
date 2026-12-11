export function formatINR(n) { return Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 }); }
export function formatDate(dateStr) { if (!dateStr) return '\u2014'; return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
