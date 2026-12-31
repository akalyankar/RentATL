// Questions based on the saved plan, and the list of real bills.
{
  const $ = id => document.getElementById(id);
  const { plan } = Site.load(), r = Site.run(plan), { about, share, base } = Site;
  const today = share(base.over, base.renters);

  // Neutral wording. Someone for or against the idea could ask each one.
  const q = {
    congress: plan.aid ? `What would it take to fund rental aid for ${about(r.aided)} more metro Atlanta households, and who should get it first?`
      : plan.wages ? "Should the federal minimum wage change, and what would that do to pay, prices and jobs in Georgia?" : "",
    state: plan.wages ? "Should Georgia raise its minimum wage or let cities set their own, and what would that do to jobs?" : "",
    local: plan.homes ? `What do our zoning rules allow now, and how would about ${about(r.homes)} more homes across the metro area affect rents, schools and roads?`
      : plan.aid ? "Does our city or county pay for any rental aid now, and how does it choose who gets it?" : ""
  };
  const general = {
    congress: "How do you decide how much rental aid to fund, and who should get it first?",
    state: `About ${today} of metro Atlanta renter households pay over 30% of income on rent. What, if anything, should the state do about it?`,
    local: "What kinds of homes can be built in our community now, and should that change?"
  };
  for (const k in q) $(`q-${k}`).innerHTML = `<small>${q[k] ? "A question based on your plan" : "A question to ask"}</small><p>${q[k] || general[k]}</p>`;

  const words = Site.describe(plan);
  $("plan-words").innerHTML = `<b>${words ? `Your plan: ${words}.` : "You haven't built a plan yet, so these are general questions."}</b> <a href="simulator.html">${words ? "Change it" : "Build one"}</a>`;

  $("bills").innerHTML = BILLS.map(b => `<article class="bill">
    <div><h3>${b.name}</h3><p class="note">${b.bill}. ${b.where}.</p></div>
    <div><p>${b.does}</p><p><b>Status:</b> ${b.status} <a href="${b.url}">Source<span class="sr"> for ${b.bill}</span></a></p><p><b>What we test:</b> ${b.test}</p></div>
    <div>${b.unmodeled ? `<p class="note">Not estimated</p>` : `<button type="button" class="button quiet" data-bill="${b.id}">Try it<span class="sr">: ${b.name}</span></button>`}</div>
  </article>`).join("");
  $("bills").addEventListener("click", e => {
    const t = e.target.closest("[data-bill]");
    if (!t) return;
    const b = BILLS.find(x => x.id === t.dataset.bill);
    const p = { ...Site.NONE, ...b.plan };
    location.href = "simulator.html" + (Site.save(p, b.id) ? "" : Site.toLink(p));
  });
}
