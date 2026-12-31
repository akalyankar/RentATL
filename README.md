# RentATL

A housing policy simulator for the 11 counties of metro Atlanta. Start with today, then test a bill or set your own plan for rental aid, new homes and pay. See who it helps and what it costs. No account is needed.

## What's on the page

- **Pick something to test**: real state and federal bills. Each one moves the sliders to an example setting that we chose. Results are not predictions for the bill.
- **Build your own plan**: sliders for rental aid, new homes and pay.
- **County map**: green means fewer renters pay over 30% of income on rent, red means more. Switch between today and the policy.
- **What it means for you**: enter an income and a rent to see the share of income going to rent under your plan and each example plan. Nothing typed there leaves the browser.
- **Take it to the people who decide**: neutral questions about your plan for the offices that can act on it.
- **Who gains and who pays**: yearly estimates for renters, landlords, employers and taxpayers. Effects on homeowners and neighborhoods are not estimated.

## Run it

Open `index.html` in a browser. There is nothing to install or build.

Check the model with `node test.js`.

## Put it online

Import this repository in Vercel, choose "Other" as the framework, and deploy. GitHub Pages works too.

## Files

| File | What it holds |
|---|---|
| `model.js` | The simulation. Start here to understand the results |
| `data/counties.csv` | County figures in a readable table |
| `data.js` | The same figures plus map outlines, used by the page |
| `app.js` | Sliders, map and charts |
| `bills.js` | The bills, their sources and the example settings |
| `test.js` | Checks the model against published figures |

## Data

Census Bureau, American Community Survey 5-year estimates, 2020 to 2024. The figures were read from sites that republish Census data: tenanture.com (rent, renter share), costbycounty.com (rent as a share of income) and simplegeo.app (households, homes, cost burden). Check them against data.census.gov tables B25064, B25071, B25003, B11001, B25001 and B25070 before citing them.

## Limits

Results are estimates for comparing plans, not forecasts. The assumptions are listed under "How it works" on the page.

Bill settings are examples, not scores of the bills. Rent caps are listed but not estimated. Bill statuses were last checked on December 30, 2026.

Built with AI assistance.
