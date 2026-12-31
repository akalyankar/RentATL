// Real bills people can load into the simulator.
// "does" is what the bill's text says. "test" is the example setting we chose so
// the simulator has something to run. Bills do not come with these numbers, so a
// result is a "what if", never an estimate of the bill itself.
// Statuses were last checked on December 30, 2026.
const BILLS = [
  {
    id: "vouchers", name: "Vouchers for everyone who qualifies",
    bill: "H.R. 4872, Ending Homelessness Act of 2025", where: "U.S. Congress",
    status: "Introduced August 2025. We found no action after it was sent to committee.",
    does: "A voucher is aid that pays part of a renter's rent. This bill would make vouchers a right, starting with some of the lowest-income families in 2029 and reaching very low-income families by 2032.",
    test: "Aid for every eligible household in the model, as if fully phased in.",
    plan: { aid: 320000 }, url: "https://www.govinfo.gov/content/pkg/BILLS-119hr4872ih/html/BILLS-119hr4872ih.htm"
  },
  {
    id: "road", name: "Federal push for more homes",
    bill: "21st Century ROAD to Housing Act, Public Law 119-101", where: "U.S. Congress",
    status: "Became law July 11, 2026, without the President's signature.",
    does: "Among many other things, offers model zoning guidelines and planning grants to states and local governments. Zoning is the set of local rules on what can be built where. The guidelines are advice, so local zoning stays a local choice.",
    test: "3% more homes, as if local governments responded.",
    plan: { homes: 3 }, url: "https://www.congress.gov/crs-product/R49354"
  },
  {
    id: "adu", name: "Allow small backyard homes",
    bill: "Georgia House Bill 1166 (2026)", where: "Georgia legislature",
    status: "Passed the House in March 2026. The Senate did not pass it before the session ended.",
    does: "As passed by the House, it would have removed many local zoning barriers to second homes of up to 400 square feet on residential lots.",
    test: "1% more homes. Nobody knows how many owners would build one.",
    plan: { homes: 1 }, url: "https://www.enterprisecommunity.org/community-highlights/georgia-2026-legislative-session-wrap"
  },
  {
    id: "federalwage", name: "A $17 federal minimum wage",
    bill: "H.R. 2743, Raise the Wage Act of 2025", where: "U.S. Congress",
    status: "Introduced April 2025. We found no action after it was sent to committee.",
    does: "Raises the federal minimum wage in steps, reaching $17 an hour five years after it takes effect.",
    test: "10% higher pay for lower earners. The model has no hourly wages, so this is a stand-in.",
    plan: { wages: 10 }, url: "https://www.govinfo.gov/content/pkg/BILLS-119hr2743ih/html/BILLS-119hr2743ih.htm"
  },
  {
    id: "rentcap", name: "Let cities limit rent",
    bill: "Georgia Senate Bill 106 (2025)", where: "Georgia legislature",
    status: "We found no sign that it passed. The 2025-2026 session is over.",
    does: "Would have repealed the state ban on local rent rules. It sets no limit itself, so cities and counties would have had to act.",
    test: "Nothing. This model can't estimate what a rent cap would do.",
    plan: {}, unmodeled: true, url: "https://www.legis.ga.gov/api/legislation/document/20252026/231403"
  }
];
if (typeof module !== "undefined") module.exports = BILLS;
