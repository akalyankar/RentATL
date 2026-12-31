// RentATL model. No page code here, so it can be read and tested alone.
//
// Each county gets 200 made-up renter households whose rent-to-income ratios
// are spread around that county's real median ratio.
const STEPS = 200;
const LINE = 0.30;        // "pays too much": over 30% of income
const SEVERE = 0.50;      // "severe": over 50% of income
const AID_INCOME_CAP = 57100; // half of the 2025 metro median income for a family of four

// Spread chosen so a typical county matches metro Atlanta in 2023:
// 55.1% of renters over the 30% line and 29.7% over the 50% line.
const SPREAD = 0.773;
// Higher ratios come mostly from lower incomes, and a little from lower rents.
const INCOME_TILT = 1.25;
const RENT_TILT = 0.25;

// Inverse normal curve (Acklam's approximation).
function zScore(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p > 0.97575) return -zScore(1 - p);
  if (p < 0.02425) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5]) / ((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
  }
  const q = p - 0.5, r = q * q;
  return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q / (((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
}

function buildHouseholds(counties) {
  const list = [];
  counties.forEach((c, county) => {
    const medianIncome = (c.rent * 12) / c.ratio;
    const weight = (c.households * c.renterShare) / STEPS;
    for (let i = 0; i < STEPS; i++) {
      const z = zScore((i + 0.5) / STEPS) * SPREAD;
      list.push({ county, weight, income: medianIncome * Math.exp(-INCOME_TILT * z), rent: c.rent * Math.exp(-RENT_TILT * z) });
    }
  });
  return list;
}

// Full raise up to $50,000 of household income, fading to nothing at $70,000.
function raisedIncome(income, percent) {
  const share = Math.max(0, Math.min(1, (70000 - income) / 20000));
  return income * (1 + (percent / 100) * share);
}

// More homes lower rent. `response` is the % rent falls for each 1% more homes.
function newRent(rent, homesPercent, response) {
  return rent * (1 - (homesPercent * response) / 100);
}

// plan: { aid: households, target: "lowest" | "closest", homes: %, response, wages: % }
function simulate(households, counties, plan) {
  let payCost = 0, rentSaved = 0;
  const after = households.map(h => {
    const income = raisedIncome(h.income, plan.wages);
    payCost += (income - h.income) * h.weight;
    const rent = newRent(h.rent, plan.homes, plan.response);
    rentSaved += (h.rent - rent) * 12 * h.weight;
    return { ...h, income, rent, gap: rent - (LINE * income) / 12, aided: 0 };
  });

  // Aid pays the part of rent above 30% of income, until the slots run out.
  const queue = after.filter(h => h.gap > 0 && h.income <= AID_INCOME_CAP);
  queue.sort(plan.target === "closest" ? (a, b) => a.gap - b.gap : (a, b) => a.income - b.income);
  let slots = plan.aid, aidCost = 0;
  for (const h of queue) {
    if (slots <= 0) break;
    const used = Math.min(slots, h.weight);
    h.aided = used;
    aidCost += used * h.gap * 12;
    slots -= used;
  }

  const byCounty = counties.map(() => ({ renters: 0, over: 0, severe: 0 }));
  for (const h of after) {
    const ratio = (h.rent * 12) / h.income, left = h.weight - h.aided;
    const t = byCounty[h.county];
    t.renters += h.weight;
    if (ratio > LINE) t.over += left;
    if (ratio > SEVERE) t.severe += left;
  }
  const total = byCounty.reduce((s, t) => ({ renters: s.renters + t.renters, over: s.over + t.over, severe: s.severe + t.severe }), { renters: 0, over: 0, severe: 0 });
  return { ...total, byCounty, after, aidCost, payCost, rentSaved, aided: plan.aid - slots, homes: counties.reduce((s, c) => s + c.units, 0) * plan.homes / 100 };
}

const Model = { buildHouseholds, simulate, raisedIncome, newRent, zScore, LINE, SEVERE, AID_INCOME_CAP };
if (typeof module !== "undefined") module.exports = Model;
