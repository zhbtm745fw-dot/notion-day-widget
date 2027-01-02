(() => {
  const C = window.CONFIG, $ = id => document.getElementById(id);
  const FIELDS = ["gross", "net", "rate", "hours", "every", "first", "what", "vault", "haveVault", "have", "spend", "goal", "into", "by"];
  const MONEY = ["gross", "net", "rate", "haveVault", "have", "spend", "goal"];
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

  const start = { hours: String(C.hoursPerWeek), every: C.paidEvery, vault: C.vaultPercent ? String(C.vaultPercent) : "", into: "spend" };
  let ranges = [];  // what is typed for each set of dates: {name, from, to, max}
  function load() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private window: nothing saved */ }
    for (const f of FIELDS) $(f).value = saved[f] ?? start[f] ?? "";
    if (!$("every").value) $("every").value = "2 weeks";
    if (!$("into").value) $("into").value = "spend";
    ranges = Array.isArray(saved.ranges) ? saved.ranges : [];
    drawRanges();
  }
  function keep() {
    try { localStorage.setItem(KEY, JSON.stringify({ ...Object.fromEntries(FIELDS.map(f => [f, $(f).value])), ranges })); } catch { /* still works, just isn't saved */ }
  }

  // The sets of dates
  function drawRanges() {
    $("ranges").replaceChildren(...ranges.map((r, i) => {
      const box = el("div", null, "range");
      const field = (key, text, props) => {
        const l = el("label", text), f = el("input");
        Object.assign(f, props, { value: r[key] ?? "" });
        f.oninput = () => { r[key] = f.value; };
        l.append(f); l.className = key; return l;
      };
      const gone = el("button", "Remove", "quiet"); gone.type = "button";
      gone.setAttribute("aria-label", `Remove ${r.name || "these dates"}`);
      gone.onclick = () => { ranges.splice(i, 1); drawRanges(); changed(); $("add").focus(); };
      box.append(field("name", "Name", { maxLength: 30, placeholder: ["Winter", "Spring", "Summer", "Fall"][i % 4] }), field("max", "Max hours a week", { inputMode: "decimal", placeholder: "40" }),
        field("from", "From", { type: "date" }), field("to", "To", { type: "date" }), gone);
      return box;
    }));
    $("add").textContent = ranges.length ? "Add more dates" : "Add dates";
  }
  function readRanges() {
    const good = [], notes = [];
    let wrong = false, unfinished = false;
    ranges.forEach((r, i) => {
      const from = dateOf(r.from || ""), to = dateOf(r.to || ""), text = String(r.max ?? "").trim(), max = Number(text), box = $("ranges").children[i];
      const name = (r.name || "").trim() || `Set ${i + 1}`;
      const badMax = text !== "" && !(max >= 0 && max <= 168), badDates = from && to && to < from;
      box.querySelector(".max input").setAttribute("aria-invalid", badMax);
      box.querySelector(".to input").setAttribute("aria-invalid", !!badDates);
      if (badMax) notes.push(`${name}: max hours must be a number up to 168.`);
      if (badDates) notes.push(`${name}: the end date is before the start date.`);
      if (badMax || badDates) return wrong = true;
      if (!from || !to || text === "") return unfinished = true;
      const clash = good.find(g => from <= g.to && to >= g.from);
      if (clash) { notes.push(`${name} and ${clash.name} share some of the same dates.`); return wrong = true; }
      good.push({ name, from, to, max });
    });
    if (unfinished) notes.push("Fill in the dates and max hours for each set to count it.");
    $("rangenote").textContent = notes.join(" ");
    $("rangenote").hidden = !notes.length;
    $("rangenote").className = wrong ? "read bad" : "read";
    return { good, wrong };
  }

  function card(lead, answer, sub, mood = "") {
    $("lead").textContent = lead; $("answer").textContent = answer; $("sub").textContent = sub;
    $("card").className = mood;
    $("rows").hidden = $("more").hidden = true;
  }

  function show() {
    const v = Object.fromEntries([...MONEY, "hours", "vault"].map(id => [id, number(id)]));
    if (v.hours > 168) { $("hours").setAttribute("aria-invalid", true); v.hours = NaN; }
    if (v.vault > 100) { $("vault").setAttribute("aria-invalid", true); v.vault = NaN; }
    const sets = readRanges();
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

    const vault = (v.vault || 0) / 100;
    $("split").textContent = !(v.vault >= 0 && v.vault !== null) ? "" : ready
      ? `From a ${money(v.net)} check, ${money(v.net * vault)} goes to your Vault and ${money(v.net * (1 - vault))} to Expenditures.` : "";

    // 2. Is everything there?
    const wrong = Object.keys(v).filter(id => Number.isNaN(v[id]));
    if (wrong.length) return card("", "Check your numbers", wrong.length > 1 ? "Some of the boxes have something that isn't a number."
      : wrong[0] === "hours" ? "Hours a week must be a number up to 168." : wrong[0] === "vault" ? "The Vault percent must be a number from 0 to 100." : "One of the boxes has something that isn't a number.", "bad");
    if (swapped) return card("", "Check your paycheck", "Take-home pay can't be more than gross pay.", "bad");
    if (sets.wrong) return card("", "Check your dates", $("rangenote").textContent, "bad");
    const missing = [[v.gross > 0, "gross pay"], [v.net > 0, "take-home pay"], [v.rate > 0, "hourly pay"], [v.hours > 0 || (v.hours === 0 && sets.good.length), "hours a week"], [v.goal > 0, "amount you want"]].filter(m => !m[0]).map(m => m[1]);
    if (missing.length) return card("", "When will I have enough?", `Fill in your ${missing.length > 1 ? missing.slice(0, -1).join(", ") + " and " + missing.at(-1) : missing[0]} to get your date.`, "empty");

    // 3. The date
    const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate()), every = $("every").value;
    const p = { have: v.have || 0, haveVault: v.haveVault || 0, vault, into: $("into").value, goal: v.goal, spend: v.spend || 0, rate: v.rate, hours: v.hours, ranges: sets.good, keep: share, every, today,
      first: Calc.nextPayday(dateOf($("first").value), every, today), after: C.overtimeAfter, extra: C.overtimePay };
    const what = $("what").value.trim(), place = p.into === "vault" ? "your Vault" : "Expenditures", have = p.into === "vault" ? p.haveVault : p.have;
    const forWhat = `${money(p.goal)} in ${place}${what ? ` for ${what}` : ""}`;
    const r = Calc.plan(p);
    if (r.done) return card(forWhat, "You have enough now", `You have ${money(have)}${have > p.goal ? `, which is ${money(have - p.goal)} more than you need` : ""}.`, "good");
    if (r.never) {
      const week = r.check / Calc.WEEKS[every];
      card(forWhat, "Not at this pace", r.gain > 0.005 ? "It would take more than a lifetime of paychecks. Try more hours."
        : p.into === "vault" ? (vault ? "You wouldn't be earning anything for your Vault. Add some hours." : "Nothing goes to your Vault yet. Type a percent under Vault and Expenditures.")
        : `About ${money(week * (1 - vault))} a week would go to Expenditures${vault ? ` after ${money(week * vault)} to your Vault` : ""}, and you spend ${money(p.spend)}. Work more hours, spend less${vault ? " or send less to your Vault" : ""}.`, "bad");
    } else {
      const n = r.rows.length, weeks = Math.max(1, Math.round(Calc.daysBetween(today, r.date) / 7));
      const checks = r.rows.map(x => x.check), low = Math.min(...checks), high = Math.max(...checks), same = high - low < 0.01;
      const short0 = r.rows.find(x => x.spend < -0.005);
      card(`You'll have ${forWhat} on`, long(r.date),
        `That's ${count(n, "paycheck")} from now, about ${count(weeks, "week")}. You need ${money(p.goal - have)} more. ` +
        (same ? `Each check should be around ${money(low)} after tax` : `Checks should be between ${money(low)} and ${money(high)} after tax`) +
        (vault ? `, and ${+(vault * 100).toFixed(2)}% of each goes to your Vault.` : ".") +
        (p.spend && p.into === "spend" ? ` The ${money(p.spend)} a week you spend is already taken off.` : "") +
        (short0 ? ` Watch out: Expenditures would be below zero on ${short(short0.date)}.` : ""), "good");
      table(r, p);
    }
    $("total").textContent = r.never ? "" : `About ${count(Math.round(r.hours), "hour")} of work in total${p.ranges.length ? ", using the hours you set" : ` at ${count(p.hours, "hour")} a week`}.`;
    $("total").hidden = !!r.never;
    compare(p, r);
    by(p);
    $("extra").hidden = false;
  }

  function table(r, p) {
    const body = $("rows").tBodies[0], n = r.rows.length, few = Math.max(2, C.rowsShown);
    const shown = all || n <= few + 1 ? r.rows : [...r.rows.slice(0, few - 1), null, r.rows[n - 1]];
    $("rows").className = p.vault || p.haveVault ? "" : "novault";
    body.replaceChildren(...shown.map(row => {
      const tr = el("tr");
      if (!row) { tr.className = "gap"; const td = el("td", count(n - few, "more payday")); td.colSpan = 5; tr.append(el("td"), td); return tr; }
      const hole = el("td"); hole.append(el("i"));
      tr.append(hole, el("td", short(row.date)), el("td", String(+row.hours.toFixed(1))), el("td", money(row.check), "pay"), el("td", money(row.vault), "vault"), el("td", money(row.spend)));
      if (row === r.rows[n - 1]) tr.className = "last";
      return tr;
    }));
    $("rows").hidden = false;
    $("more").hidden = n <= few + 1;
    $("more").textContent = all ? "Show fewer" : `Show all ${n.toLocaleString("en-US")} paydays`;
  }

  // With sets of dates, these are only answers to read. Without, a tap switches your usual week to it.
  function compare(p, mine) {
    const dated = p.ranges.length > 0, tile = (tag, name, r) => { const b = el(tag, null, "tile"); b.append(el("span", name), el("b", r.date ? short(r.date) : "Not at this pace")); return b; };
    const list = [...new Set(dated ? C.compareHours : [...C.compareHours, p.hours])].sort((a, b) => a - b);
    const tiles = list.map(hours => {
      const b = tile(dated ? "div" : "button", `${count(hours, "hour")} a week`, Calc.plan(p, hours));
      if (!dated) { b.type = "button"; b.setAttribute("aria-pressed", hours === p.hours); b.onclick = () => { $("hours").value = hours; changed(); }; }
      return b;
    });
    if (dated) { const m = tile("div", "The hours you set", mine); m.classList.add("mine"); tiles.unshift(m); }
    $("compare").replaceChildren(...tiles);
    $("comparenote").hidden = !dated;
  }

  function by(p) {
    const date = dateOf($("by").value), out = $("byanswer"), place = p.into === "vault" ? "your Vault" : "Expenditures";
    if (!date) return out.textContent = "Pick the day you want it by to see the hours a week.";
    if (date < p.today) return out.textContent = "That day has passed.";
    const r = Calc.hoursBy(p, date);
    if (!r.paydays) return out.textContent = `There's no payday before then. The next one is ${short(p.first)}.`;
    if (r.hours == null) return out.textContent = p.into === "vault" && !p.vault ? "Nothing goes to your Vault yet, so type a percent first."
      : r.open ? "There aren't enough hours in a week for that. Pick a later day."
      : `Not possible with your max hours. Working all of them, you'd have ${money(r.most)} in ${place} on ${short(r.last)}.`;
    const limits = r.capped.map(c => `${count(c.max, "hour")} from ${short(c.from)} to ${short(c.to)}`);
    out.textContent = `Work about ${count(r.hours, "hour")} a week` + (limits.length ? `, but only ${limits.join(" and ")} (your max)` : "") +
      `. You'd have ${money(p.goal)} in ${place} on ${short(r.last)}, after ${count(r.paydays, "paycheck")} and about ${count(Math.round(r.worked), "hour")} of work.` +
      (r.hours > 60 ? " That's a lot of hours, so a later day may be easier." : "");
  }

  function changed() { all = false; show(); keep(); }
  $("form").addEventListener("input", e => { if (e.target.id === "slide") $("hours").value = e.target.value; changed(); });
  $("form").addEventListener("submit", e => e.preventDefault());
  $("by").addEventListener("input", changed);
  $("add").onclick = () => {
    const last = dateOf(ranges.at(-1)?.to || "");  // the next set starts the day after the one before
    if (last) last.setDate(last.getDate() + 1);
    ranges.push({ name: "", max: "", to: "", from: last ? [last.getFullYear(), String(last.getMonth() + 1).padStart(2, "0"), String(last.getDate()).padStart(2, "0")].join("-") : "" });
    drawRanges(); changed();
    $("ranges").lastChild.querySelector("input").focus();
  };
  $("more").onclick = () => { all = !all; show(); };
  $("clear").onclick = () => {
    if (!confirm("Clear everything you typed?")) return;
    try { localStorage.removeItem(KEY); } catch { /* nothing was saved */ }
    load(); all = false; show();
  };
  load(); show();
})();
