// One household's share of income spent on rent, under each plan.
// The numbers typed here stay in this tab. They are never saved to a link or sent.
{
  const $ = id => document.getElementById(id), KEY = "rentatl-mine";
  const { model, PRESETS, num } = Site, plan = Site.load().plan, mineIsNone = Site.same(plan, Site.NONE);
  const EXAMPLE = { inc: "42000", rent: "1650" };
  let typed = { ...EXAMPLE };
  try { const s = JSON.parse(sessionStorage.getItem(KEY)); if (s) typed = { inc: String(s.inc), rent: String(s.rent) }; } catch {}

  const percent = n => n > 999 ? "999%+" : `${Math.round(n)}%`;
  function under(p, inc, rent) {
    const i = model.raisedIncome(inc, p.wages), m = model.newRent(rent, p.homes, p.response);
    const gap = m - model.LINE * i / 12;
    return { share: 1200 * m / i, gap, canAid: gap > 0.5 && i <= model.AID_INCOME_CAP };
  }

  function draw() {
    const inc = parseFloat(typed.inc), rent = parseFloat(typed.rent);
    $("example").hidden = typed.inc !== EXAMPLE.inc || typed.rent !== EXAMPLE.rent;
    const bad = !(inc >= 0) || !(rent >= 0) ? "Enter an income and a rent."
      : inc === 0 ? "With no income, there is no share to work out." : "";
    if (bad) {
      $("verdict").innerHTML = `<b class="words">${bad}</b>${inc === 0 && rent > 0 ? "<p>Any rent is above the 30% line. In this model, aid would cover all of it.</p>" : ""}`;
      $("compare").innerHTML = ""; $("compare-note").textContent = "";
      return;
    }
    const t = under(Site.NONE, inc, rent);
    $("verdict").innerHTML = `<b>${percent(t.share)}</b><p>of this income goes to rent today.</p><p>${t.gap > 0.5
      ? `That is $${num(t.gap)} a month above the 30% line${t.share > 50 ? ", and past the 50% line too" : ""}.`
      : "That is within the 30% line."}</p>`;

    const rows = [["Today", Site.NONE, ""], ["Your plan", plan, mineIsNone ? "No plan yet. Build one in the simulator." : ""],
      ...["aid", "build", "mix"].map(k => [PRESETS[k].name, PRESETS[k].plan, ""])];
    $("compare").innerHTML = rows.map(([name, p, note]) => {
      const u = under(p, inc, rent);
      const say = note || (p.aid && u.canAid ? "30% if chosen for aid"
        : p.aid && u.gap > 0.5 ? "Income is too high for aid in this model" : u.gap > 0.5 ? "of income, above the line" : "of income, within the line");
      return `<div class="row"><b>${name}</b><span class="track" aria-hidden="true"><i class="now" style="transform:scaleX(${Math.min(1, u.share / 100)})"></i></span><span><strong>${percent(u.share)}</strong>${say}</span></div>`;
    }).join("");
    $("compare-note").textContent = "Aid is limited, so not every household that qualifies would get it. \"Build first\" uses the middle setting for how much rent falls.";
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
  $("plan-words").textContent = mineIsNone ? "You haven't built a plan yet." : `Your plan: ${Site.describe(plan)}.`;
}
