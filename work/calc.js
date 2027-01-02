// The math, kept apart from the page. Money that goes in is before tax. Money that comes out is take-home.
const Calc = (() => {
  const WEEKS = { "week": 1, "2 weeks": 2, "half month": 52 / 24, "month": 52 / 12 };
  const day = (y, m, d) => new Date(y, m, d);
  const lastDay = (y, m) => day(y, m + 1, 0).getDate();
  const inMonth = (y, m, d) => { const f = day(y, m, 1); return day(f.getFullYear(), f.getMonth(), Math.min(d, lastDay(f.getFullYear(), f.getMonth()))); };
  // Counted on the calendar, so a clock change never adds or loses a day
  const daysBetween = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);

  // The payday that comes n paydays after the first one
  function payday(first, every, n) {
    const y = first.getFullYear(), m = first.getMonth(), d = first.getDate();
    if (every === "week" || every === "2 weeks") return day(y, m, d + n * 7 * WEEKS[every]);
    if (every === "month") return inMonth(y, m + n, d === lastDay(y, m) && d >= 28 ? 31 : d);
    const end = d === lastDay(y, m) && d >= 28;
    const two = d === 15 || end ? [15, 31] : d < 15 ? [d, d + 15] : [d - 15, d];  // the 15th and the last day, or two dates 15 days apart
    const i = (d <= 15 ? 0 : 1) + n;
    return inMonth(y, m + Math.floor(i / 2), two[((i % 2) + 2) % 2]);
  }

  // If the payday typed in has passed, move on to the next one
  function nextPayday(typed, every, today) {
    if (!typed) return payday(today, every, 1);
    let n = 0;
    while (payday(typed, every, n) < today) n++;
    return payday(typed, every, n);
  }

  const weekGross = (hours, rate, after, extra) => Math.min(hours, after) * rate + Math.max(hours - after, 0) * rate * extra;

  // One paycheck: it pays for the days since the payday before it.
  // p.ranges = [{from, to, max}] are dates with their own hours, and every other day uses p.hours.
  // With a cap, you work that many hours everywhere, but never past a range's max.
  function paycheck(p, n, cap) {
    const date = payday(p.first, p.every, n), before = payday(p.first, p.every, n - 1), weeks = WEEKS[p.every];
    const days = daysBetween(before, date), usual = cap ?? p.hours;
    let left = days, hours = 0, gross = 0;
    const add = (d, h) => { hours += d / days * weeks * h; gross += d / days * weeks * weekGross(h, p.rate, p.after, p.extra); };
    for (const r of p.ranges || []) {
      const d = Math.min(days, daysBetween(before, r.to)) - Math.max(0, daysBetween(before, r.from) - 1);
      if (d > 0) { left -= d; add(d, cap == null ? r.max : Math.min(cap, r.max)); }
    }
    add(left, usual);
    const check = gross * p.keep, toVault = check * p.vault;
    return { date, hours, check, toVault, toSpend: check - toVault, open: left > 0 };
  }

  // Each payday in turn. The Vault gets its percent, Expenditures gets the rest, and spending comes out of Expenditures day by day.
  function* paydays(p, cap) {
    let vault = p.haveVault, paid = p.have, hours = 0;
    for (let n = 0; n < 3000; n++) {
      const c = paycheck(p, n, cap);
      vault += c.toVault; paid += c.toSpend; hours += c.hours;
      const spend = paid - p.spend * daysBetween(p.today, c.date) / 7;
      yield { ...c, vault, spend, total: p.into === "vault" ? vault : spend, worked: hours };
    }
  }

  // Every payday until the goal is reached
  function plan(p, cap) {
    const rows = [];
    if ((p.into === "vault" ? p.haveVault : p.have) >= p.goal) return { rows, done: true };
    const end = Math.max(0, ...(p.ranges || []).map(r => +r.to));
    for (const row of paydays(p, cap)) {
      rows.push(row);
      if (row.total + 0.005 >= p.goal) return { rows, date: row.date, hours: row.worked };
      // Past the last range every check is the same, so if the total isn't growing it never will
      const gain = p.into === "vault" ? row.toVault : row.toSpend - p.spend * WEEKS[p.every];
      if (gain <= 0.005 && rows.length > 2 && +payday(p.first, p.every, rows.length - 2) >= end) return { rows, never: true, gain, check: row.check };
    }
    return { rows, never: true, gain: 1, check: rows.at(-1).check };
  }

  // Hours a week needed to have the goal by a date, to the nearest half hour up
  function hoursBy(p, by) {
    let n = 0;
    while (n < 3000 && payday(p.first, p.every, n) <= by) n++;
    if (!n) return { paydays: 0 };
    const at = cap => { let i = 0, open = false; for (const r of paydays(p, cap)) { open ||= r.open; if (++i === n) return { ...r, open }; } };
    const last = payday(p.first, p.every, n - 1), top = at(168);
    if (top.total + 0.005 < p.goal) return { paydays: n, last, most: top.total, open: top.open };
    let lo = 0, hi = 336;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (at(mid / 2).total + 0.005 >= p.goal) hi = mid; else lo = mid + 1; }
    const start = payday(p.first, p.every, -1), hours = lo / 2;
    return { paydays: n, last, hours, worked: at(hours).worked, capped: (p.ranges || []).filter(r => r.max < hours && r.to > start && r.from <= last) };
  }

  return { WEEKS, payday, nextPayday, weekGross, paycheck, plan, hoursBy, daysBetween };
})();
if (typeof module !== "undefined") module.exports = Calc;
