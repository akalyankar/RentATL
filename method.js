// Model starting point beside the Census figure for each county.
{
  const { counties, base, share } = Site;
  document.getElementById("check").innerHTML = counties.map((c, i) =>
    `<tr><th scope="row">${c.name}</th><td>${share(base.byCounty[i].over, base.byCounty[i].renters)}</td><td>${share(c.census, 1)}</td></tr>`).join("");
}
