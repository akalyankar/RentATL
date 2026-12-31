// A question based on the saved plan, and one real bill to try.
{
  const $ = id => document.getElementById(id), { plan } = Site.load();
  if (plan.aid) $("q-plan").textContent = `What would it take to fund rental aid for ${Site.about(Site.run(plan).aided)} more metro Atlanta households, and who should get it first?`;
  $("bill").innerHTML = `<h2>A real idea in Congress</h2>
    <p class="lede" style="margin-top:18px">${BILL.name}. ${BILL.does}</p>
    <p class="note">${BILL.bill}. ${BILL.status} <a href="${BILL.url}">Read the bill</a></p>
    <p style="margin-top:24px"><button type="button" class="button" id="go">Try this idea</button></p>`;
  $("go").addEventListener("click", () => {
    location.href = "simulator.html" + (Site.save(BILL.plan) ? "" : Site.toLink(BILL.plan));
  });
}
