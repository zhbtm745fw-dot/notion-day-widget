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
    return inMonth(y, m + Math.floor(i / 2), two[i % 2]);
  }

  // If the payday typed in has passed, move on to the next one
  function nextPayday(typed, every, today) {
    if (!typed) return payday(today, every, 1);
    let n = 0;
    while (payday(typed, every, n) < today) n++;
    return payday(typed, every, n);
  }

  const weekGross = (hours, rate, after, extra) => Math.min(hours, after) * rate + Math.max(hours - after, 0) * rate * extra;
  const hoursFor = (gross, rate, after, extra) => gross <= after * rate ? gross / rate : after + (gross - after * rate) / (rate * extra);

  // Every payday until the goal is reached. Spending comes out day by day, pay lands on paydays.
  function plan(p) {
    const check = weekGross(p.hours, p.rate, p.after, p.extra) * WEEKS[p.every] * p.keep;
    const rows = [];
    if (p.have >= p.goal) return { check, rows, done: true };
    const gain = check - p.spend * WEEKS[p.every];
    for (let n = 0; n < 3000; n++) {
      const date = payday(p.first, p.every, n);
      const total = p.have + check * (n + 1) - p.spend * daysBetween(p.today, date) / 7;
      rows.push({ date, total });
      if (total + 0.005 >= p.goal) return { check, rows, date };
      if (gain <= 0.005 && n > 2) break;
    }
    return { check, rows, never: true, gain };
  }

  // Hours a week needed to have the goal by a date
  function hoursBy(p, by) {
    let n = 0;
    while (n < 3000 && payday(p.first, p.every, n) <= by) n++;
    if (!n) return { paydays: 0 };
    const last = payday(p.first, p.every, n - 1);
    const need = (p.goal - p.have + p.spend * daysBetween(p.today, last) / 7) / n;
    const hours = hoursFor(Math.max(need, 0) / WEEKS[p.every] / p.keep, p.rate, p.after, p.extra);
    return { paydays: n, last, hours: Math.ceil(hours * 2 - 1e-6) / 2 };
  }

  return { WEEKS, payday, nextPayday, weekGross, hoursFor, plan, hoursBy, daysBetween };
})();
if (typeof module !== "undefined") module.exports = Calc;
