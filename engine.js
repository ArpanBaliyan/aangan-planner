// Aangan household model. No storage, network, catalog read or input mutation.
(function (root) {
  'use strict';
  const blank = x => x == null || (typeof x === 'string' && !x.trim());
  const num = x => typeof x === 'number' || typeof x === 'string' && !blank(x) ? Number(x) : NaN;
  const sum = (items, fn) => items.reduce((s, item) => s + fn(item), 0);
  const tidy = n => Math.abs(n) < 1e-7 ? 0 : n;
  const flows = ['income', 'expenses', 'emi', 'loanInterest', 'premiums', 'cardCost',
    'cardInterest', 'cardPayments', 'cardFees', 'rewards', 'goals', 'contributions', 'skipped'];
  function emi(balance, apr, months) {
    const p = num(balance), r = num(apr) / 1200, n = num(months);
    if (![p, r, n].every(Number.isFinite) || p < 0 || r < 0 || !Number.isInteger(n) || n < 1) return NaN;
    return r ? p * r / -Math.expm1(-n * Math.log1p(r)) : p / n;
  }
  function project(plan = {}, scenario = 'Base') {
    const messages = new Set(), warn = text => messages.add(text);
    const years = [], months = [];
    let firstGap = null;
    const check = (x, label, def = 0, lo = 0, hi = 1e15, int = false, required = true) => {
      if (!required && blank(x)) return def;
      const n = num(x);
      if (Number.isFinite(n) && n >= lo && n <= hi && (!int || Number.isInteger(n))) return n;
      warn(label + ' is missing or out of range. Using ' + def + ' for this estimate.');
      return def;
    };
    const rows = key => Array.isArray(plan[key]) ? plan[key].filter(x => x && typeof x === 'object') : [];
    const label = (type, i) => type + ' ' + (i + 1) + ' ';
    const horizon = check(plan.horizon, 'Years', 1, 1, 100, true);
    const inflation = check(plan.inflation, 'Annual inflation (%)', 0, -90, 500);
    const override = (x, name) => check(x, name + 'inflation (%)', inflation, -90, 500, false, false);
    let cash = check(plan.cash, 'Starting cash', 0, -1e15);
    if (cash < 0) warn('Opening cash is already negative.');
    let shock = 0;
    if (scenario === 'Downside') shock = -check(plan.down, 'Downside change (points)', 0, 0, 1000);
    else if (scenario === 'Upside') shock = check(plan.up, 'Upside change (points)', 0, 0, 1000);
    else if (scenario !== 'Base') warn('Unknown scenario. Using Base.');
    const people = rows('people').map((p, i) => {
      const key = label('Person', i);
      // Legacy plans without a stop age keep their horizon. Only explicit zero confirms it.
      const omitted = blank(p.until);
      const until = omitted ? 0 : num(p.until);
      const invalid = !Number.isInteger(until) || until < 0 || until > 120;
      const income = check(p.income, key + 'monthly income');
      if (invalid) warn(key + 'income stop age must be a whole number from 0 to 120. Income excluded until corrected.');
      else if (omitted && income) warn(key + 'income stop age is blank. Income continues throughout the forecast. Enter 0 to confirm or set a stop age.');
      const age = check(p.age, key + 'age', invalid ? 0 : until, 0, 120, true, !invalid && until > 0);
      return {age, until: invalid ? 0 : until, income: invalid ? 0 : income,
        growth: check(p.growth, key + 'annual growth (%)', 0, -100, 500)};
    });
    const expenses = rows('expenses').map((e, i) => ({
      amount: check(e.amount, label('Expense', i) + 'monthly amount'),
      inflation: override(e.inflation, label('Expense', i))
    }));
    const goals = rows('goals').map((g, i) => {
      const key = label('Goal', i);
      const year = check(g.year, key + 'due year', 1, 1, 1000, true);
      if (year > horizon) warn(key + 'falls beyond the forecast. Its cost is excluded.');
      const amount = check(g.amount, key + 'cost today');
      return {year, due: year > horizon ? 0 : amount * (1 + override(g.inflation, key) / 100) ** year};
    });
    const premiumsByMonth = Array(13).fill(0);
    rows('policies').forEach((p, i) => {
      const key = label('Policy', i);
      const m = check(p.month, key + 'due month', 1, 1, 12, true);
      premiumsByMonth[m] += check(p.premium, key + 'annual premium');
      if (!(num(p.cover) > 0)) warn(key + 'has no confirmed cover amount. Check the policy wording.');
    });
    const loans = rows('loans').map((l, i) => {
      const key = label('Loan', i);
      const balance = check(l.balance, key + 'outstanding amount');
      const apr = check(l.apr, key + 'annual borrowing rate (%)', 0, 0, 500, false, !!balance);
      const term = check(l.months, key + 'months left', 0, 1, 12000, true, !!balance);
      if (!term && balance) warn(key + 'has no usable term. Interest accrues without payments.');
      return {balance, rate: apr / 1200, term, payment: term ? emi(balance, apr, term) : 0};
    });
    const cards = rows('cards').map((c, i) => {
      const key = label('Card', i);
      const balance = check(c.balance, key + 'old balance', 0, 0, 1e15, false, false);
      const rate = check(c.apr, key + 'annual rate (%)', 0, 0, 500, false, !!balance) / 1200;
      const payment = check(c.payment, key + 'old balance payment', 0, 0, 1e15, false, !!balance);
      if (balance && payment <= balance * rate) warn(key + 'payment does not reduce the old balance.');
      const spend = check(c.spend, key + 'eligible spend');
      if (balance && spend) warn(key + 'has an old balance. New purchases may also attract interest. This estimate omits it.');
      return {balance, rate, payment, spend, fee: check(c.fee, key + 'annual fee'),
        reward: check(c.reward, key + 'cash reward (%)', 0, 0, 100, false, !!spend) / 100,
        cap: blank(c.cap) ? Infinity : check(c.cap, key + 'monthly reward cap')};
    });
    const spend = sum(cards, c => c.spend);
    const investments = rows('investments').map((v, i) => {
      const key = label('Investment', i);
      const balance = check(v.opening, key + 'starting value'), sip = check(v.sip, key + 'monthly contribution');
      const rate = num(v.rate), known = Number.isFinite(rate) && rate >= -100 && rate <= 1000;
      if (!known) warn(key + 'needs an annual net return. Value held flat in every scenario pending input.');
      const net = known ? rate + shock : 0;
      if (net < -100) warn(key + 'return limited to a total loss of 100%.');
      return {balance, sip, factor: Math.max(0, 1 + net / 100) ** (1 / 12)};
    });
    const requested = sum(investments, v => v.sip);
    const debt = () => sum(loans, l => l.balance) + sum(cards, c => c.balance);
    for (let year = 1; year <= horizon; year++) {
      const y = year - 1;
      const income = sum(people, p => p.until && p.age + y >= p.until ? 0 : p.income * (1 + p.growth / 100) ** y);
      if (year === 1 && !income) warn('No income in year one. Check the amounts and stop ages.');
      const bills = sum(expenses, e => e.amount * (1 + e.inflation / 100) ** y);
      const scale = spend > bills ? bills / spend : 1;
      if (scale < 1) warn('Card spend exceeds household expenses. Reward-eligible spend was reduced proportionally.');
      const rewards = sum(cards, c => Math.min(c.cap, c.spend * scale * c.reward));
      const goalCost = sum(goals, g => g.year === year ? g.due : 0);
      const annual = {year};
      for (const key of flows) annual[key] = 0;
      for (let m = 1; m <= 12; m++) {
        const month = y * 12 + m;
        const row = {year, month, income, expenses: bills, emi: 0, loanInterest: 0, premiums: premiumsByMonth[m],
          cardPayments: 0, cardInterest: 0, cardFees: m === 1 ? sum(cards, c => c.fee) : 0,
          rewards, goals: m === 12 ? goalCost : 0};
        for (const l of loans) {
          if (!l.balance) continue;
          const interest = l.balance * l.rate, due = l.balance + interest;
          const paid = l.term === month ? due : Math.min(l.payment, due);
          row.loanInterest += interest;
          row.emi += paid;
          l.balance = tidy(due - paid);
        }
        for (const c of cards) {
          if (!c.balance) continue;
          const interest = c.balance * c.rate, due = c.balance + interest;
          const paid = Math.min(c.payment, due);
          row.cardInterest += interest;
          row.cardPayments += paid;
          c.balance = tidy(due - paid);
        }
        row.cardCost = row.cardPayments + row.cardFees - rewards;
        cash = tidy(cash + income - bills - row.emi - row.premiums - row.cardCost - row.goals);
        if (cash < 0 && firstGap === null) {
          firstGap = month;
          warn('Cash falls below zero in month ' + month + '. The gap carries forward without selling investments or pricing new borrowing.');
        }
        row.contributions = Math.min(Math.max(0, cash), requested);
        row.skipped = tidy(requested - row.contributions);
        if (row.skipped > 0) warn('Some planned investments could not be funded. Contributions share available cash proportionally.');
        const fraction = requested ? row.contributions / requested : 0;
        cash = tidy(cash - row.contributions);
        for (const v of investments) v.balance = v.balance * v.factor + v.sip * fraction;
        row.cash = cash;
        row.portfolio = sum(investments, v => v.balance);
        row.debt = debt();
        row.nominal = cash + row.portfolio - row.debt;
        row.real = row.nominal / (1 + inflation / 100) ** (month / 12);
        if (!Number.isFinite(row.real) || !Number.isFinite(row.nominal)) {
          warn('Values exceeded the calculation range. Shorten the horizon or check the rates. Only completed years are shown.');
          return {years, months: months.slice(0, y * 12), warnings: [...messages], firstGap};
        }
        for (const key of flows) annual[key] += row[key];
        months.push(row);
        if (m === 12) for (const key of ['cash','portfolio','debt','nominal','real']) annual[key] = row[key];
      }
      years.push(annual);
    }
    return {years, months, warnings: [...messages], firstGap};
  }
  root.Finance = Object.freeze({project, emi});
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Finance;
})(globalThis);
