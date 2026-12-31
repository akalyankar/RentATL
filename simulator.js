// The simulator page: reads the sliders, runs model.js, writes the results.
{
  const $ = id => document.getElementById(id), all = q => [...document.querySelectorAll(q)];
  const { counties, NONE, PRESETS, run, base, same, num, about, share, money } = Site;
  let { plan, bill } = Site.load();
  let measure = "over", when = "plan", picked = 7, speak;
  const LINE = { over: "30%", severe: "50%" };
  const frac = (t, k = measure) => 100 * t[k] / t.renters;
  const helpedBy = r => Math.max(0, base.over - r.over);

  // Pale to red to dark red, on a fixed scale from 0% to 70% so colors always mean the same thing.
  const STOPS = [[0, [253, 234, 231]], [45, [196, 18, 47]], [70, [74, 5, 18]]], TOP = 70;
  const shade = p => {
    const v = Math.max(0, Math.min(TOP, p)), k = v <= STOPS[1][0] ? 0 : 1, [x, a] = STOPS[k], [y, b] = STOPS[k + 1];
    return a.map((n, i) => Math.round(n + (b[i] - n) * (v - x) / (y - x)));
  };
  const inkOn = rgb => {
    const [r, g, b] = rgb.map(n => (n /= 255) <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
    return .2126 * r + .7152 * g + .0722 * b > .18 ? "#141111" : "#fff";
  };
  const css = rgb => `rgb(${rgb.join(" ")})`;
  $("ramp").style.background = `linear-gradient(90deg,${STOPS.map(([at, c]) => `${css(c)} ${100 * at / TOP}%`)})`;

  $("map").innerHTML = counties.map((c, i) =>
    `<g data-i="${i}" tabindex="0" role="button"><path d="${c.d}"/><text x="${c.x}" y="${c.y}">${c.name}</text><text class="n" x="${c.x}" y="${c.y + 26}"></text></g>`).join("");
  const shapes = [...$("map").children];
  $("county").innerHTML = counties.map((c, i) => `<option value="${i}">${c.name}</option>`).join("");
  $("bars").innerHTML = counties.map(c =>
    `<div class="row"><b>${c.name}</b><span class="track" aria-hidden="true"><i class="was"></i><i class="now"></i></span><span></span></div>`).join("");
  const bars = [...$("bars").children];

  function setInputs() {
    for (const k of ["aid", "homes", "wages"]) $(k).value = plan[k];
    for (const k of ["target", "response"]) all(`[name=${k}]`).forEach(x => { x.checked = x.value === String(plan[k]); });
  }

  // Rent's response to new homes is uncertain, so show both ends of it.
  function drawResults(r) {
    const low = plan.homes && run({ ...plan, response: 0.1 }), high = plan.homes && run({ ...plan, response: 1 });
    const span = (f, unit = "") => {
      const a = f(high), b = f(low);
      return a === b ? "" : `range ${unit === "%" ? `${a.slice(0, -1)} to ${b}` : `${a} to ${b}`}`;
    };
    const set = (k, value, sub) => { $(`r-${k}`).textContent = value; $(`s-${k}`).textContent = sub; };
    for (const k of ["over", "severe"]) {
      const v = share(r[k], r.renters), was = share(base[k], base.renters);
      set(k, v, plan.homes ? span(x => share(x[k], x.renters), "%") || `today ${was}` : v === was ? "same as today" : `today ${was}`);
    }
    set("helped", about(helpedBy(r)), plan.homes ? `range ${about(helpedBy(low))} to ${about(helpedBy(high))}` : "no longer over 30%");
    set("cost", money(r.aidCost, true), plan.homes && plan.aid ? span(x => money(x.aidCost, true)) || "rental aid only" : "rental aid only");
    $("range-note").innerHTML = plan.homes
      ? `<b>Research disagrees on this.</b> The share paying over 30% would be ${share(low.over, low.renters)} if rent falls 0.1% for each 1% more homes, and ${share(high.over, high.renters)} if it falls 1%.` : "";
    clearTimeout(speak);
    speak = setTimeout(() => {
      $("spoken").textContent = `Estimate: ${share(r.over, r.renters)} pay over 30% of income, ${share(r.severe, r.renters)} pay over 50%, ${about(helpedBy(r))} households helped, public cost ${money(r.aidCost)} a year.`;
    }, 700);
  }

  function drawBill() {
    const b = BILLS.find(x => x.id === bill), box = $("bill-note");
    box.hidden = !b;
    if (b) box.innerHTML = `<p><b>Testing an idea from ${b.bill}.</b> ${b.test} We chose this setting. It does not score the bill.</p>${
      same(plan, { ...NONE, ...b.plan }) ? "" : "<p>You changed the sliders, so this is now your version.</p>"}<p><a href="who-decides.html#bills">See all bills</a></p>`;
  }

  function drawPlace(r) {
    const seen = when === "today" ? base : r;
    $("map-title").textContent = `Renters paying over ${LINE[measure]} of income`;
    $("bars-title").textContent = `Over ${LINE[measure]} of income, county by county`;
    all("[data-measure]").forEach(b => b.setAttribute("aria-pressed", b.dataset.measure === measure));
    all("[data-when]").forEach(b => b.setAttribute("aria-pressed", b.dataset.when === when));
    shapes.forEach((g, i) => {
      const p = frac(seen.byCounty[i]), rgb = shade(p);
      g.classList.toggle("on", i === picked);
      g.setAttribute("aria-pressed", i === picked);
      g.setAttribute("aria-label", `${counties[i].name}: ${Math.round(p)}% of renters pay over ${LINE[measure]}`);
      g.children[0].style.fill = css(rgb);
      g.children[1].style.fill = g.children[2].style.fill = inkOn(rgb);
      g.children[2].textContent = `${Math.round(p)}%`;
    });
    bars.forEach((row, i) => {
      const was = frac(base.byCounty[i]), now = frac(r.byCounty[i]);
      row.children[1].children[0].style.transform = `scaleX(${was / TOP})`;
      row.children[1].children[1].style.transform = `scaleX(${now / TOP})`;
      row.children[2].textContent = Math.abs(was - now) < .05 ? `${was.toFixed(1)}%, no change` : `${was.toFixed(1)}% to ${now.toFixed(1)}%`;
    });
    const c = counties[picked], b = base.byCounty[picked], n = r.byCounty[picked];
    $("county").value = picked;
    $("detail").innerHTML = `Median rent, the middle rent, is <b>$${num(c.rent)}</b> a month. Of about ${about(n.renters)} renter households, <b>${about(n.over)}</b> pay over 30% of income under this plan, compared with ${about(b.over)} today. <b>${about(n.severe)}</b> pay over 50%, compared with ${about(b.severe)} today.`;
  }

  function drawPeople(r) {
    const homes = counties.reduce((s, c) => s + c.households, 0), rows = [
      ["Renters", helpedBy(r) > 50 ? `${about(helpedBy(r))} helped` : "", `${helpedBy(r) > 50 ? "These households no longer pay over 30% of income on rent. " : ""}About ${about(r.severe)} would still pay over 50%, compared with ${about(base.severe)} today.${r.rentSaved ? ` Lower rents save all renters ${money(r.rentSaved)}.` : ""}`],
      ["Landlords", r.rentSaved ? `${money(r.rentSaved)} less` : "", r.rentSaved ? "Less rent collected on today's rentals. Owners of new buildings would gain tenants." : "Rents stay the same in this plan. Aid goes toward rent that tenants already owe."],
      ["Employers", r.payCost ? `${money(r.payCost)} more` : "", r.payCost ? "Higher pay for workers. Some employers may raise prices or hire less, which is not counted." : "This plan does not change pay."],
      ["Taxpayers", r.aidCost ? `${money(r.aidCost)} more` : "", r.aidCost ? `The cost of rental aid. It equals $${num(r.aidCost / homes)} for every household in the 11 counties, though federal taxes from elsewhere could cover much of it.` : "This plan has no rental aid to pay for."],
      ["Homeowners", "Not estimated", plan.homes ? `About ${about(r.homes)} new homes could change home values, traffic and school enrollment.` : "This plan adds no homes."]
    ];
    $("people").innerHTML = rows.map(([who, what, why]) =>
      `<div><dt>${who}</dt><dd class="what${what && what !== "Not estimated" ? "" : " none"}">${what || "No change"}</dd><dd>${why}</dd></div>`).join("");
  }

  function sentence(r) {
    const parts = [];
    if (plan.aid) parts.push(`rental aid for ${num(r.aided)} households, ${plan.target === "closest" ? "smallest gaps" : "lowest incomes"} first`);
    if (plan.homes) parts.push(`${plan.homes}% more homes, about ${about(r.homes)}`);
    if (plan.wages) parts.push(`${plan.wages}% higher pay for lower earners`);
    if (!parts.length) return `With no new plan, an estimated ${share(base.over, base.renters)} of metro Atlanta renter households pay over 30% of income on rent, and ${share(base.severe, base.renters)} pay over 50%.`;
    return `My plan: ${parts.join("; ")}. The estimate: the share of renters paying over 30% of income goes from ${share(base.over, base.renters)} to ${share(r.over, r.renters)}. The share paying over 50% goes from ${share(base.severe, base.renters)} to ${share(r.severe, r.renters)}. Public cost: ${money(r.aidCost)} a year.`;
  }

  function draw() {
    const r = run(plan);
    for (const k of ["aid", "homes", "wages"]) $(k).style.setProperty("--p", `${100 * plan[k] / Site.LIMITS[k]}%`);
    $("aid-v").textContent = !plan.aid ? "None" : r.aided < plan.aid - 1 ? `${about(r.aided)} households, everyone eligible` : `${num(plan.aid)} households`;
    $("homes-v").textContent = plan.homes ? `${plan.homes}%, about ${about(r.homes)}` : "None";
    $("wages-v").textContent = plan.wages ? `${plan.wages}%` : "None";
    for (const k of ["aid", "homes", "wages"]) $(k).setAttribute("aria-valuetext", $(`${k}-v`).textContent);
    $("paycost").textContent = plan.wages ? `Employers would pay about ${money(r.payCost)} more a year. That is not in the public cost.` : "";
    all("[data-preset]").forEach(b => b.setAttribute("aria-pressed", same(plan, PRESETS[b.dataset.preset].plan)));
    drawResults(r); drawBill(); drawPlace(r); drawPeople(r);
    $("summary").textContent = sentence(r);
  }
  function change() { when = "plan"; Site.save(plan, bill); draw(); }

  $("plan").addEventListener("submit", e => e.preventDefault());
  $("plan").addEventListener("input", e => {
    const t = e.target;
    if (t.name === "target") plan.target = t.value;
    else if (t.name === "response") plan.response = +t.value;
    else plan[t.id] = +t.value;
    change();
  });
  $("presets").addEventListener("click", e => {
    const k = e.target.dataset.preset;
    if (k) { plan = { ...PRESETS[k].plan }; bill = ""; setInputs(); change(); }
  });
  $("measure").addEventListener("click", e => { if (e.target.dataset.measure) { measure = e.target.dataset.measure; draw(); } });
  $("when").addEventListener("click", e => { if (e.target.dataset.when) { when = e.target.dataset.when; draw(); } });
  const pick = e => { const g = e.target.closest("[data-i]"); if (g) { picked = +g.dataset.i; draw(); } };
  $("map").addEventListener("click", pick);
  $("map").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(e); } });
  $("county").addEventListener("change", () => { picked = +$("county").value; draw(); });
  $("copy").addEventListener("click", async () => {
    let said = "Copied";
    try { await navigator.clipboard.writeText($("summary").textContent); } catch { said = "Select the text above to copy"; }
    $("copy").textContent = $("copied").textContent = said;
    setTimeout(() => { $("copy").textContent = "Copy my plan"; $("copied").textContent = ""; }, 2500);
  });

  setInputs();
  draw();
}
