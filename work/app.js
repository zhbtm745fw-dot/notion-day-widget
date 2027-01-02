(() => {
  const C = window.CONFIG, $ = id => document.getElementById(id);
  const FIELDS = ["gross", "net", "rate", "hours", "every", "first", "what", "have", "goal", "spend", "by"];
  const MONEY = ["gross", "net", "rate", "have", "goal", "spend"];
  const KEY = "work-calculator";
  const money = n => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
  const long = d => d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const short = d => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const count = (n, one, many = one + "s") => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  let all = false;

  const dateOf = v => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  function number(id) {
    const text = $(id).value.replace(/[$,\s]/g, "");
    const n = text === "" ? null : Number(text);
    const bad = n !== null && !(n >= 0 && isFinite(n));
    $(id).setAttribute("aria-invalid", bad);
    return bad ? NaN : n;
  }

  const start = { hours: String(C.hoursPerWeek), every: C.paidEvery };
  function load() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private window: nothing saved */ }
    for (const f of FIELDS) $(f).value = saved[f] ?? start[f] ?? "";
    if (!$("every").value) $("every").value = "2 weeks";
  }
  function keep() {
    try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(FIELDS.map(f => [f, $(f).value])))); } catch { /* still works, just isn't saved */ }
  }

  function card(lead, answer, sub, mood = "") {
    $("lead").textContent = lead; $("answer").textContent = answer; $("sub").textContent = sub;
    $("card").className = mood;
    $("rows").hidden = $("more").hidden = true;
  }

  function show() {
    const v = Object.fromEntries([...MONEY, "hours"].map(id => [id, number(id)]));
    if (v.hours > 168) { $("hours").setAttribute("aria-invalid", true); v.hours = NaN; }
    if (v.hours >= 1) $("slide").value = v.hours;
    $("extra").hidden = true;

    // 1. What gets taken out
    const swapped = v.gross > 0 && v.net > v.gross;
    const ready = v.gross > 0 && v.net > 0 && !swapped, share = ready ? v.net / v.gross : null;
    $("tax").className = "read" + (swapped ? " bad" : "");
    $("tax").textContent = swapped ? "Take-home is bigger than gross. Check that they aren't swapped."
      : !ready ? "Fill in both and you'll see how much is taken out."
      : `${((1 - share) * 100).toFixed(1)}% is taken out, or ${money(v.gross - v.net)} of that check.` +
        (v.rate > 0 ? ` So ${money(v.rate)} an hour is really ${money(v.rate * share)}.` : "");

    // 2. Is everything there?
    const wrong = Object.keys(v).filter(id => Number.isNaN(v[id]));
    if (wrong.length) return card("", "Check your numbers", v.hours !== v.hours && wrong.length === 1 ? "Hours a week must be a number up to 168." : "One of the boxes has something that isn't a number.", "bad");
    const missing = [[v.gross > 0, "gross pay"], [v.net > 0, "take-home pay"], [v.rate > 0, "hourly pay"], [v.hours > 0, "hours a week"], [v.goal > 0, "money you need"]].filter(m => !m[0]).map(m => m[1]);
    if (swapped) return card("", "Check your paycheck", "Take-home pay can't be more than gross pay.", "bad");
    if (missing.length) return card("", "When will I have enough?", `Fill in your ${missing.length > 1 ? missing.slice(0, -1).join(", ") + " and " + missing.at(-1) : missing[0]} to get your date.`, "empty");

    // 3. The date
    const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), every = $("every").value;
    const p = { have: v.have || 0, goal: v.goal, spend: v.spend || 0, rate: v.rate, hours: v.hours, keep: share, every, today,
      first: Calc.nextPayday(dateOf($("first").value), every, today), after: C.overtimeAfter, extra: C.overtimePay };
    const what = $("what").value.trim(), forWhat = what ? `${money(p.goal)} for ${what}` : money(p.goal);
    const r = Calc.plan(p), left = p.goal - p.have;
    if (r.done) return card(forWhat, "You have enough now", `You have ${money(p.have)}${p.have > p.goal ? `, which is ${money(p.have - p.goal)} more than you need` : ""}.`, "good");
    if (r.never) {
      card(forWhat, "Not at this pace", r.gain <= 0.005
        ? `You'd take home about ${money(r.check / Calc.WEEKS[every])} a week and spend ${money(p.spend)}. Work more hours or spend less.`
        : "It would take more than a lifetime of paychecks. Try more hours.", "bad");
    } else {
      const n = r.rows.length, over = p.hours - p.after;
      const weeks = Math.max(1, Math.round(Calc.daysBetween(today, r.date) / 7));
      card(`You'll have ${forWhat} on`, long(r.date),
        `That's ${count(n, "paycheck")} from now, about ${count(weeks, "week")}. You need ${money(left)} more, and each check should be around ${money(r.check)} after tax.` +
        (p.spend ? ` The ${money(p.spend)} a week you spend is already taken off.` : "") +
        (over > 0 && p.extra > 1 ? ` That counts ${count(over, "overtime hour")} a week.` : ""), "good");
      table(r, p);
    }
    compare(p);
    by(p);
    $("extra").hidden = false;
  }

  function table(r, p) {
    const body = $("rows").tBodies[0], n = r.rows.length, few = Math.max(2, C.rowsShown);
    const shown = all || n <= few + 1 ? r.rows : [...r.rows.slice(0, few - 1), null, r.rows[n - 1]];
    body.replaceChildren(...shown.map(row => {
      const tr = el("tr");
      if (!row) { tr.className = "gap"; const td = el("td", count(n - few, "more payday")); td.colSpan = 3; tr.append(el("td"), td); return tr; }
      const hole = el("td"); hole.append(el("i"));
      tr.append(hole, el("td", short(row.date)), el("td", money(r.check)), el("td", money(row.total)));
      if (row === r.rows[n - 1]) tr.className = "last";
      return tr;
    }));
    $("rows").hidden = false;
    $("more").hidden = n <= few + 1;
    $("more").textContent = all ? "Show fewer" : `Show all ${n.toLocaleString("en-US")} paydays`;
  }

  function compare(p) {
    const list = [...new Set([...C.compareHours, p.hours])].sort((a, b) => a - b);
    $("compare").replaceChildren(...list.map(hours => {
      const r = Calc.plan({ ...p, hours }), b = el("button");
      b.type = "button";
      b.append(el("span", `${count(hours, "hour")} a week`), el("b", r.date ? short(r.date) : "Not at this pace"));
      b.setAttribute("aria-pressed", hours === p.hours);
      b.onclick = () => { $("hours").value = hours; changed(); };
      return b;
    }));
  }

  function by(p) {
    const date = dateOf($("by").value), out = $("byanswer");
    if (!date) return out.textContent = "Pick a day to see how many hours it takes.";
    if (date < p.today) return out.textContent = "That day has passed.";
    const r = Calc.hoursBy(p, date);
    out.textContent = !r.paydays ? `There's no payday before then. The next one is ${short(p.first)}.`
      : r.hours > 168 ? "There aren't enough hours in a week for that. Pick a later day."
      : `Work about ${count(r.hours, "hour")} a week. You'd have it on ${short(r.last)}, after ${count(r.paydays, "paycheck")}.` +
        (r.hours > 60 ? " That's a lot of hours, so a later day may be easier." : "");
  }

  function changed() { all = false; show(); keep(); }
  $("form").addEventListener("input", e => { if (e.target.id === "slide") $("hours").value = e.target.value; changed(); });
  $("form").addEventListener("submit", e => e.preventDefault());
  $("by").addEventListener("input", changed);
  $("more").onclick = () => { all = !all; show(); };
  $("clear").onclick = () => {
    if (!confirm("Clear everything you typed?")) return;
    try { localStorage.removeItem(KEY); } catch { /* nothing was saved */ }
    load(); all = false; show();
  };
  load(); show();
})();
