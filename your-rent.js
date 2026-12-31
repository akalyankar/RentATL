// One household's share of income spent on rent, and the part aid would cover.
// The numbers typed here stay in this tab. They are never put in a link or sent.
{
  const $ = id => document.getElementById(id), KEY = "rentatl-mine", { model, num } = Site;
  const EXAMPLE = { inc: "42000", rent: "1650" };
  let typed = { ...EXAMPLE };
  try { const s = JSON.parse(sessionStorage.getItem(KEY)); if (s) typed = { inc: String(s.inc), rent: String(s.rent) }; } catch {}

  function draw() {
    const inc = parseFloat(typed.inc), rent = parseFloat(typed.rent), box = $("slice");
    $("example").hidden = typed.inc !== EXAMPLE.inc || typed.rent !== EXAMPLE.rent;
    const ready = inc > 0 && rent >= 0;
    box.hidden = !ready;
    if (!ready) {
      $("says").textContent = inc === 0 ? "With no income, there is no share to work out." : "Enter an income and a rent.";
      $("more").textContent = inc === 0 && rent > 0 ? "In this model, aid would cover all of the rent." : "";
      return;
    }
    const share = 12 * rent / inc, gap = rent - model.LINE * inc / 12, can = inc <= model.AID_INCOME_CAP;
    $("says").innerHTML = `<b>${share > 9.99 ? "Over 999" : Math.round(100 * share)}%</b> of this income goes to rent.`;
    box.style.setProperty("--all", Math.min(1, share));
    box.style.setProperty("--own", Math.min(model.LINE, share));
    box.style.setProperty("--over", can ? "var(--aid)" : "var(--half)");
    $("more").textContent = gap < .5 ? "That is within the 30% line many housing programs use."
      : can ? `If this household got aid, it would pay the blue part: about $${num(gap)} a month.`
      : `The red part is above the 30% line. This income is too high for aid in this model.`;
  }
  for (const k of ["inc", "rent"]) {
    $(k).value = typed[k];
    $(k).addEventListener("input", () => {
      typed[k] = $(k).value;
      try { sessionStorage.setItem(KEY, JSON.stringify(typed)); } catch {}
      draw();
    });
  }
  $("mine").addEventListener("submit", e => e.preventDefault());
  draw();
}
