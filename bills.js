// One real bill about rental aid that people can try.
// "does" is what the bill's text says. "test" is the example setting we chose. It does not score the bill.
// Status last checked on December 30, 2026.
const BILL = {
  name: "Vouchers for everyone who qualifies",
  bill: "H.R. 4872, the Ending Homelessness Act of 2025",
  status: "Introduced in August 2025. We found no action after it was sent to committee, as of December 30, 2026.",
  does: "It would make vouchers a right, starting with some of the lowest-income families in 2029 and reaching very low-income families by 2032.",
  test: "We test it as aid for every eligible household in the model. We chose that setting. It does not score the bill.",
  plan: { aid: 320000, target: "lowest" },
  url: "https://www.govinfo.gov/content/pkg/BILLS-119hr4872ih/html/BILLS-119hr4872ih.htm"
};
if (typeof module !== "undefined") module.exports = BILL;
