# RentATL

There isn't enough rental aid for everyone who needs it. **Who should get it first?** RentATL shows what changes when you choose, across 11 metro Atlanta counties: Cherokee, Clayton, Cobb, DeKalb, Douglas, Fayette, Forsyth, Fulton, Gwinnett, Henry and Rockdale.

It compares choices. It does not say what will happen.

![The Try it page: one choice, one slider and 100 houses](images/simulator.png)

## Why it matters

Two plans can help the same number of households and still help very different people. If aid for 50,000 households goes to the lowest incomes first, fewer renters are left paying more than half their income on rent. If it goes to the households that need the least money first, that number does not move. The second plan costs much less, though, and the same money could reach more households. RentATL makes that choice easy to see.

## Run it

Open `index.html` in a browser. There is nothing to install or build.

Check the model, data, links and pages with `node test.js`.

## Pages

| Page | What it does |
|---|---|
| `index.html` | A scroll story about the two plans |
| `simulator.html` | Try it: who goes first, how many get help, and what changes |
| `your-rent.html` | One household's share of income spent on rent, and what aid would cover |
| `who-decides.html` | Who in government can act on rental aid, and one real bill |
| `method.html` | How the model works, its limits and its sources |
| `brief.html` | The author's policy brief. Not in the menu until it is written |

## How the model works

`model.js` builds 200 example renter households for each county, spread around that county's real median rent and rent-to-income figures. Aid pays all rent above 30% of income, for households earning up to $57,100, in the order you choose. Then the model counts how many still pay more than half.

The model can also test new homes and higher pay. The site leaves those at zero, to stay on one issue.

Every result on the site is calculated from `model.js`. None are typed in.

| File | What it holds |
|---|---|
| `model.js` | The simulation. Start here |
| `data/counties.csv`, `data.js` | County figures, and the same figures plus map outlines |
| `site.js` | The saved plan, shared links, number formats and the 100 houses |
| `dots.js` | The dot map |
| `home.js`, `simulator.js`, `your-rent.js`, `who-decides.js`, `method.js` | Code for each page |
| `bills.js` | The real bill and the example setting chosen for it |
| `test.js` | Checks everything above |

## Data

U.S. Census Bureau, 2024 American Community Survey 5-year estimates, read from the Census API on December 30, 2026. Tables B25064, B25070, B25071, B25003, B11001 and B25001. The share paying 30% or more leaves out renters whose share the Census could not calculate. In every county, the model's starting point is within 4 points of that figure.

## Limits

- The houses and dots are examples, not real people or addresses.
- It leaves out the office costs of running a program, rents rising because of aid, and people moving.
- It leaves out differences between households with similar incomes, and differences inside a county.
- The bill's setting is an example, not a score of the bill. Its status was last checked on December 30, 2026.

## Privacy

No accounts, cookies or tracking. The plan is saved in the visitor's own browser. Shared links hold only the plan, never an income or rent.

## Credits

Made by Sumedha Annepu. Built with AI assistance. The Barlow fonts are used under the SIL Open Font License (`fonts/OFL.txt`).
