// The "Try it" page: one choice, one slider, one picture.
{
  const $ = id => document.getElementById(id), radios = [...document.querySelectorAll("[name=target]")];
  const { counties, run, base, about, inHundred, money, MAX } = Site;
  const most = run({ aid: MAX }).aidCost;
  let { plan, linked } = Site.load(), speak;

  function draw() {
    const r = run(plan), n = inHundred(r.severe, r.renters);
    $("aid").value = plan.aid;
    $("aid").style.setProperty("--p", `${100 * plan.aid / MAX}%`);
    radios.forEach(x => { x.checked = x.value === plan.target; });
    const all = r.aided < plan.aid - 1;
    $("amount").innerHTML = `${about(r.aided)} <small>households${all ? ", everyone eligible" : ""}</small>`;
    $("aid").setAttribute("aria-valuetext", $("amount").textContent);
    $("says").textContent = `${n} in 100 renters still pay more than half their income on rent.`;
    Site.houses($("houses"), r);
    $("cost").textContent = `Costs about ${money(r.aidCost)} a year`;
    $("cost-bar").style.transform = `scaleX(${r.aidCost / most})`;

    const bill = plan.aid === BILL.plan.aid && plan.target === BILL.plan.target;
    $("note").hidden = !bill && !linked;
    $("note").textContent = bill ? `This is like ${BILL.bill}. ${BILL.test}` : linked ? "This plan came from a shared link. Change anything to make it yours." : "";

    const aided = counties.map(() => 0);
    r.after.forEach(h => { aided[h.county] += h.aided; });
    $("table").innerHTML = `<caption class="sr">Renters paying more than half their income, by county</caption><thead><tr><th scope="col">Out of 100 renters</th><th scope="col">Over half today</th><th scope="col">Over half with your plan</th><th scope="col">Get aid</th></tr></thead><tbody>${counties.map((c, i) => {
      const b = base.byCounty[i], p = r.byCounty[i];
      return `<tr><th scope="row">${c.name}</th><td>${inHundred(b.severe, b.renters)}</td><td>${inHundred(p.severe, p.renters)}</td><td>${inHundred(aided[i], p.renters)}</td></tr>`;
    }).join("")}</tbody>`;
    clearTimeout(speak);
    speak = setTimeout(() => { $("spoken").textContent = `${$("says").textContent} ${$("cost").textContent}.`; }, 700);
  }

  $("plan").addEventListener("submit", e => e.preventDefault());
  $("plan").addEventListener("input", e => {
    if (e.target.name === "target") plan.target = e.target.value; else plan.aid = +e.target.value;
    linked = false;
    Site.save(plan);
    draw();
  });
  $("share").addEventListener("click", async () => {
    const link = location.href.split("#")[0] + Site.toLink(plan);
    let said = "Copied";
    try { await navigator.clipboard.writeText(link); }
    catch { said = "Copy it from the box"; $("by-hand").hidden = false; $("by-hand").value = link; $("by-hand").select(); }
    $("share").textContent = $("copied").textContent = said;
    setTimeout(() => { $("share").textContent = "Copy a link to my plan"; $("copied").textContent = ""; }, 2500);
  });
  // Pasting a shared link while this page is already open.
  addEventListener("hashchange", () => { if (Site.fromLink(location.hash)) { ({ plan, linked } = Site.load()); draw(); } });
  draw();
}
