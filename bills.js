// Real bills people can try in the simulator.
// "does" is what the bill's text says. "test" is the example setting we chose so
// the simulator has something to run. Bills do not come with these numbers, so a
// result here is a "what if", never a prediction for the bill.
// Statuses were last checked on December 30, 2026.
const BILLS = [
  {
    id: "vouchers", topic: "Rental aid", name: "Vouchers for everyone who qualifies",
    bill: "H.R. 4872, Ending Homelessness Act of 2025", where: "U.S. Congress",
    status: "Introduced August 2025. We found no sign that it passed.",
    does: "Makes housing vouchers a right for families who qualify, starting with the poorest and reaching all very low-income families by 2032.",
    test: "Aid for every eligible household in the model, as if fully phased in.",
    plan: { aid: 320000 }, url: "https://www.govinfo.gov/content/pkg/BILLS-119hr4872ih/pdf/BILLS-119hr4872ih.pdf"
  },
  {
    id: "federalwage", topic: "Pay", name: "A $17 federal minimum wage",
    bill: "H.R. 2743, Raise the Wage Act of 2025", where: "U.S. Congress",
    status: "Introduced April 2025. We found no sign that it passed.",
    does: "Raises the federal minimum wage in steps, reaching $17 an hour five years after it takes effect.",
    test: "10% higher pay for lower earners. The model has no hourly wages, so this is a stand-in.",
    plan: { wages: 10 }, url: "https://www.govinfo.gov/content/pkg/BILLS-119hr2743ih/pdf/BILLS-119hr2743ih.pdf"
  },
  {
    id: "localwage", topic: "Pay", name: "Let cities set their own minimum wage",
    bill: "Georgia House Bill 1157 (2026)", where: "Georgia legislature",
    status: "We found no sign that it passed. The 2025-2026 session is over.",
    does: "Ends the state ban on local wage rules. It sets no wage itself, so cities and counties would have to act.",
    test: "5% higher pay for lower earners, as if all 11 counties acted.",
    plan: { wages: 5 }, url: "https://www.legis.ga.gov/api/legislation/document/20252026/241190"
  },
  {
    id: "adu", topic: "Homes", name: "Allow small backyard homes",
    bill: "Georgia House Bill 1166 (2026)", where: "Georgia legislature",
    status: "Passed the House in March 2026, then died in the Senate.",
    does: "Would have removed local zoning barriers to second homes of up to 400 square feet on many residential lots.",
    test: "1% more homes. Nobody knows how many owners would build one.",
    plan: { homes: 1 }, url: "https://hoaweekly.com/georgia-latest-hb-1166-adu-bill-died-and-missed-covenants/"
  },
  {
    id: "road", topic: "Homes", name: "Federal push for more homes",
    bill: "21st Century ROAD to Housing Act", where: "U.S. Congress",
    status: "Became law July 11, 2026.",
    does: "Among other things, offers zoning guidelines and grants that reward places for adding homes. It does not appear to force local zoning changes.",
    test: "3% more homes, as if local governments responded.",
    plan: { homes: 3 }, url: "https://bipartisanpolicy.org/hub/21st-century-road-to-housing-act-implementation-tracker/"
  },
  {
    id: "rentcap", topic: "Rent rules", name: "Let cities limit rent",
    bill: "Georgia Senate Bill 106 and House Bill 299 (2025)", where: "Georgia legislature",
    status: "We found no sign that either passed. The 2025-2026 session is over.",
    does: "Repeals the state ban on local rent rules. It sets no cap itself, so cities and counties would have to act.",
    test: "Nothing. This model can't estimate rent caps, so the map stays the same as today.",
    plan: {}, unmodeled: true, url: "https://www.legis.ga.gov/api/legislation/document/20252026/231403"
  }
];
if (typeof module !== "undefined") module.exports = BILLS;
