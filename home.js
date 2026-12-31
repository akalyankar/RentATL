// Fills in the two-plan comparison on the home page. Every number is calculated.
{
  const { run, base, share, money, about, reach } = Site;
  const SLOTS = 50000;
  const low = run({ aid: SLOTS, target: "lowest" }), close = run({ aid: SLOTS, target: "closest" });
  const text = {
    "over-now": `Today it is ${share(base.over, base.renters)}.`,
    "severe-now": `Today it is ${share(base.severe, base.renters)}.`,
    "low-over": share(low.over, low.renters), "close-over": share(close.over, close.renters),
    "low-severe": share(low.severe, low.renters), "close-severe": share(close.severe, close.renters),
    "low-cost": money(low.aidCost, true), "close-cost": money(close.aidCost, true),
    "budget": `If each plan had ${money(low.aidCost)} a year.`,
    "low-reach": about(low.aided), "close-reach": about(reach("closest", low.aidCost))
  };
  document.querySelectorAll("[data-n]").forEach(el => { el.textContent = text[el.dataset.n]; });
}
