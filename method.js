// Model starting point beside the Census figure for each county.
document.getElementById("check").innerHTML = Site.counties.map((c, i) => {
  const b = Site.base.byCounty[i];
  return `<tr><th scope="row">${c.name}</th><td>${(100 * b.over / b.renters).toFixed(1)}%</td><td>${(100 * c.census).toFixed(1)}%</td></tr>`;
}).join("");
