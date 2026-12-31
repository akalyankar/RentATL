// The home page: the scroll story, then the two plans side by side.
// Every number is calculated by model.js.
{
  const $ = id => document.getElementById(id), root = document.documentElement;
  const { counties, model, run, base, share, money, about, num, reach } = Site;
  const SLOTS = 50000, COUNTY = 1; // Clayton, which has the highest share over 30%
  root.classList.add("js");

  /* ---- The side-by-side table ---- */
  const low = run({ aid: SLOTS, target: "lowest" }), close = run({ aid: SLOTS, target: "closest" });
  const clayton = base.byCounty[COUNTY];
  const dots = Dots.build(counties);
  const text = {
    "dots": ` That is about ${about(dots.length)} dots.`,
    "rent": `$${num(counties[COUNTY].rent)}`,
    "clayton": ` About ${share(clayton.over, clayton.renters)} of its renters pay over 30% of income.`,
    "over-now": `Today it is ${share(base.over, base.renters)}.`,
    "severe-now": `Today it is ${share(base.severe, base.renters)}.`,
    "low-over": share(low.over, low.renters), "close-over": share(close.over, close.renters),
    "low-severe": share(low.severe, low.renters), "close-severe": share(close.severe, close.renters),
    "low-cost": money(low.aidCost, true), "close-cost": money(close.aidCost, true),
    "budget": `If each plan had ${money(low.aidCost)} a year.`,
    "low-reach": about(low.aided), "close-reach": about(reach("closest", low.aidCost))
  };
  document.querySelectorAll("[data-n]").forEach(el => { el.textContent = text[el.dataset.n]; });

  /* ---- What each dot shows at each moment ---- */
  const { OK, OVER, SEVERE, AID } = Dots;
  const today = Dots.states(dots, base, model);
  // Run the model at 51 aid levels from 0 to 50,000, so numbers and dots in between are real results too.
  const STEPS = 50;
  const path = target => {
    const results = Array.from({ length: STEPS + 1 }, (_, i) => run({ aid: SLOTS * i / STEPS, target }));
    const at = new Uint8Array(dots.length).fill(255); // the step at which each dot gets aid
    results.forEach((r, i) => Dots.states(dots, r, model).forEach((s, d) => { if (s === AID && at[d] === 255) at[d] = i; }));
    return { results, at };
  };
  const paths = { low: path("lowest"), close: path("closest") };

  const finals = { over: share(base.over, base.renters), severe: share(base.severe, base.renters), low: text["low-severe"], close: text["close-severe"] };
  // Screen readers always get the finished number. The moving one is only for the eye.
  const counters = {};
  document.querySelectorAll("[data-count]").forEach(el => {
    el.innerHTML = `<span class="sr">${finals[el.dataset.count]}</span><span aria-hidden="true">${finals[el.dataset.count]}</span>`;
    counters[el.dataset.count] = el.lastChild;
  });
  const write = (el, s) => { if (el.textContent !== s) el.textContent = s; };

  // stage of color: over = share of over-30% dots shown, severe = same for over-50%, aid = 0 to 1 along one plan
  const shown = new Uint8Array(dots.length);
  function color(over, severe, plan, aid) {
    const step = Math.round(aid * STEPS), at = plan && step > 0 ? paths[plan].at : null;
    for (let i = 0; i < dots.length; i++) {
      const s = today[i], turn = dots[i].turn;
      shown[i] = at && at[i] <= step ? AID : s === SEVERE && turn < severe ? SEVERE : s !== OK && turn < over ? OVER : OK;
    }
    return shown;
  }

  /* ---- Stills: one picture for each scene, used when motion is off ---- */
  const stills = [];
  function drawStills() {
    if (!stills.length) document.querySelectorAll(".still").forEach(c => stills.push({ c, map: Dots.create(c, counties, dots) }));
    for (const { c, map } of stills) {
      if (!map.measure()) continue;
      map.readColors();
      const k = c.dataset.still, plan = k === "low" || k === "close" ? k : "";
      map.draw({ shown: color(k === "all" ? 0 : 1, k === "all" || k === "over" ? 0 : 1, plan, plan ? 1 : 0), names: true, plain: k === "all" ? 1 : 0, ...(k === "county" ? { focus: COUNTY, dim: .75 } : {}) });
    }
  }

  /* ---- The live story ---- */
  // Positions are in screens of scrolling. Scenes overlap a little so there is never an empty frame.
  const END = 13;
  const T = {
    s1: [0, 1], s2a: [.55, .9, 1.55, 1.9], s2b: [2.35, 2.75, 3.2, 3.5],
    s3a: [3.5, 3.8, 4.7, 5], s3b: [5, 5.3, 6.1, 6.4], s4: [6.7, 7.1, 7.7, 8], s5: [8.35, 8.65, 9.9, 10.2], s6: [10.2, 10.5, 13, 14]
  };
  const span = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
  const ease = t => t * t * (3 - 2 * t);
  const scenes = Object.keys(T).filter(k => k !== "s1").map(k => ({ el: $(k), t: T[k] }));
  const story = $("story"), stage = $("stage"), hero = $("s1"), key = $("key"), late = [...document.querySelectorAll(".late")];
  const middle = dots.reduce((b, d, i) => Math.hypot(d.x - 300, d.y - 390) < Math.hypot(dots[b].x - 300, dots[b].y - 390) ? i : b, 0);

  let map, views, top = 0, plate = 0, wide = true, goal = 0, at = -1, frame = 0, live = false;

  function layout() {
    map.measure();
    const { w, h } = map.size();
    wide = w > 760;
    top = parseFloat(getComputedStyle(stage).top);
    plate = document.querySelector(".brand").offsetWidth / stage.clientWidth;
    const all = wide ? map.fit(w * .52, 24, w * .44, h - 90) : map.fit(10, h * .48, w - 20, h * .52 - 54);
    const c = counties[COUNTY], shape = Dots.outline(c), xs = shape.map(p => p[0]), ys = shape.map(p => p[1]);
    const cw = Math.max(...xs) - Math.min(...xs), ch = Math.max(...ys) - Math.min(...ys);
    const box = wide ? { w: w * .42, h: h - 130 } : { w: w - 60, h: h * .5 - 60 };
    views = {
      all,
      one: { cx: dots[middle].x, cy: dots[middle].y, sx: all.sx, sy: all.sy, k: Math.min(w, h) * (wide ? .27 : .23) / Dots.RADIUS[0] },
      county: { cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2, sx: all.sx, sy: all.sy, k: Math.min(box.w / cw, box.h / ch) }
    };
    story.style.height = `${stage.clientHeight * (END + 1)}px`;
  }
  // Zoom evenly between two views, keeping the target steady on screen.
  function between(a, b, t) {
    if (t <= 0) return a;
    if (t >= 1) return b;
    const k = a.k * (b.k / a.k) ** t, m = a.k === b.k ? t : (1 / k - 1 / a.k) / (1 / b.k - 1 / a.k);
    return { cx: a.cx + (b.cx - a.cx) * m, cy: a.cy + (b.cy - a.cy) * m, sx: a.sx, sy: a.sy, k };
  }

  function render(p) {
    // Scene 1 shrinks into the red RentATL plate in the header.
    const s = ease(span(p, ...T.s1));
    hero.style.transform = `translate3d(0,${-top * ease(span(p, .7, 1))}px,0) scale(${1 - s * (1 - plate)})`;
    hero.style.opacity = 1 - span(p, .92, 1);
    hero.style.pointerEvents = p > .5 ? "none" : "";

    for (const { el, t: [a, b, c, d] } of scenes) {
      const arrive = ease(span(p, a, b)), leave = ease(span(p, c, d));
      el.style.opacity = arrive * (1 - leave);
      el.style.transform = `scale(${.86 + .14 * arrive - .1 * leave})`;
    }
    late[0].style.opacity = span(p, 9.4, 9.6);
    late[1].style.opacity = span(p, 11.4, 11.6);
    key.style.opacity = span(p, 2.6, 2.9);

    const over = span(p, 3.6, 4.3), severe = span(p, 5.05, 5.7);
    const first = span(p, 8.75, 9.55) * (1 - span(p, 10.15, 10.5)), second = span(p, 10.7, 11.45);
    const plan = p < 10.6 ? "low" : "close", aid = p < 10.6 ? first : second;
    const pick = (path, t) => { const r = path.results[Math.round(t * STEPS)]; return share(r.severe, r.renters); };
    write(counters.over, share(base.over * over, base.renters));
    write(counters.severe, share(base.severe * severe, base.renters));
    write(counters.low, pick(paths.low, p < 9.6 ? first : 1));
    write(counters.close, pick(paths.close, second));
    write($("k0").lastChild, over < 1 ? "Not sorted yet" : "Under 30%");
    write($("k1").lastChild, severe < 1 ? "Over 30%" : "30% to 50%");
    $("k0").firstChild.style.background = p < 3.6 ? "var(--ink)" : "";
    [1, over > 0, severe > 0, aid > 0].forEach((on, i) => { $(`k${i}`).style.opacity = on ? 1 : 0; });

    const out = ease(span(p, 1.5, 2.6)), zoom = ease(span(p, 6.3, 6.95)) * (1 - ease(span(p, 7.75, 8.35)));
    const o = { shown: color(over, severe, plan, aid), plain: 1 - over };
    if (p < 2.6) Object.assign(o, { view: between(views.one, views.all, out), only: middle, others: span(p, 1.55, 2.1) });
    else Object.assign(o, { view: between(views.all, views.county, zoom), names: zoom === 0 && (wide || p < 3.5), focus: COUNTY, dim: (wide ? .82 : .92) * zoom });
    map.draw(o);
  }

  // Glide the last few pixels so a mouse wheel looks smooth. The page itself scrolls normally.
  function tick() {
    frame = 0;
    if (!live) return;
    const gap = goal - at;
    at = Math.abs(gap) < .002 || Math.abs(gap) > 2.5 ? goal : at + gap * .22;
    render(at);
    if (at !== goal) frame = requestAnimationFrame(tick);
  }
  function follow() {
    if (!live) return;
    const next = Math.max(0, Math.min(END, (scrollY - story.offsetTop + top) / stage.clientHeight));
    if (next !== goal || at < 0) { goal = next; if (!frame) frame = requestAnimationFrame(tick); }
  }

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  function setup() {
    const want = !calm.matches && innerHeight >= 520 && innerWidth >= 300;
    if (want !== live || !map && want) {
      live = want;
      root.classList.toggle("live", live);
      if (!live) {
        story.style.height = "";
        document.querySelectorAll("#stage [style]").forEach(el => { el.style.transform = el.style.opacity = el.style.pointerEvents = ""; });
        for (const k in counters) write(counters[k], finals[k]);
      }
    }
    if (live) {
      if (!map) map = Dots.create($("story-map"), counties, dots);
      map.readColors(); layout(); at = -1; follow();
    } else drawStills();
  }
  setup();
  hero.addEventListener("focusin", () => { if (live && at > .3) scrollTo(0, 0); });
  addEventListener("scroll", follow, { passive: true });
  addEventListener("resize", setup);
  calm.addEventListener("change", setup);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", setup);
  document.fonts?.ready.then(setup);
}
