# RentATL

A housing policy simulator for 11 metro Atlanta counties: Cherokee, Clayton, Cobb, DeKalb, Douglas, Fayette, Forsyth, Fulton, Gwinnett, Henry and Rockdale. Add rental aid, new homes or higher pay, then see who is helped, who pays and which part of government can act.

It compares choices. It does not say what will happen.

![The simulator with its sliders, results bar and dot map](images/simulator.png)

## Why it matters

Two plans can look equal and still help very different people. Give rental aid to 50,000 households, and the share of renters paying over 30% of income falls by the same amount whether the aid goes to the lowest incomes or the smallest gaps first. At that size, only "lowest incomes first" lowers the share paying over 50%. It also costs much more, and for the same money "smallest gaps first" reaches more households. RentATL makes that choice easy to see.

## Run it

Open `index.html` in a browser. There is nothing to install or build.

Check the model, data, links and pages with `node test.js`.

## Pages

| Page | What it does |
|---|---|
| `index.html` | A scroll story about who gets help first |
| `simulator.html` | Sliders, dot map, county results, who gains and who pays |
| `your-rent.html` | One household's share of income spent on rent under each plan |
| `who-decides.html` | What each level of government controls, questions to ask, and real bills to try |
| `method.html` | How the model works, its limits and its sources |
| `brief.html` | The author's policy brief. Not in the menu until it is written |

## How the model works

`model.js` builds 200 example renter households for each county, spread around that county's real median rent and rent-to-income figures. Each slider changes their income, their rent or the aid they get. The model then counts again how many pay over 30% and over 50% of income.

- **Rental aid** pays all rent above 30% of income, for households earning up to $57,100.
- **More homes** lowers every rent by the same percent. Research disagrees on how much, so the user chooses 0.1%, 0.5% or 1% for each 1% more homes.
- **Higher pay** applies in full up to $50,000 of household income and fades out by $70,000.

Every result on the site is calculated from `model.js`. None are typed in.

| File | What it holds |
|---|---|
| `model.js` | The simulation. Start here |
| `data/counties.csv`, `data.js` | County figures, and the same figures plus map outlines |
| `site.js` | The saved plan, shared links and number formats |
| `dots.js` | The dot map |
| `home.js`, `simulator.js`, `your-rent.js`, `who-decides.js`, `method.js` | Code for each page |
| `bills.js` | Real bills and the example settings chosen for them |
| `test.js` | Checks everything above |

## Data

U.S. Census Bureau, 2024 American Community Survey 5-year estimates, read from the Census API on December 30, 2026. Tables B25064, B25070, B25071, B25003, B11001 and B25001. The share paying 30% or more leaves out renters whose share the Census could not calculate. In every county, the model's starting point is within 4 points of that figure.

## Limits

- The households and dots are examples, not real people or addresses.
- It leaves out people moving, rents rising because of aid, the time and public cost of building, and effects on home values, traffic, schools and health.
- The wage slider assumes all income is wages and no jobs are lost, so it is a best case.
- Bill settings are examples, not scores of the bills. Statuses were last checked on December 30, 2026.

## Privacy

No accounts, cookies or tracking. The plan is saved in the visitor's own browser. Shared links hold only slider settings, never an income or rent.

## Credits

Made by Sumedha Annepu. Built with AI assistance. The Barlow fonts are used under the SIL Open Font License (`fonts/OFL.txt`).
