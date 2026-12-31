// The dot map. Each dot is 500 renter households, tied to one example household from
// model.js. The top half works out dots and needs no browser. The bottom half draws them.
// Dots are examples, not real people or addresses.
const Dots = (() => {
  const SIZE = 500, EXAMPLES = 200;            // households per dot, examples per county
  const REST = 0, HALF = 1, AID = 2; // everyone else, over half of income, gets aid

  // The same "random" numbers every time, so the map never changes between visits.
  function seeded(n) {
    return () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(list, rand) {
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
  }
  const outline = c => c.d.slice(1, -1).split("L").map(p => p.split(" ").map(Number));

  function inside(shape, x, y) {
    let hit = false;
    for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
      const [ax, ay] = shape[i], [bx, by] = shape[j];
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
    }
    return hit;
  }

  // An even honeycomb of points inside a county. The spacing shrinks until enough fit.
  function fill(shape, want, rand) {
    const xs = shape.map(p => p[0]), ys = shape.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const grid = (gap, dx, dy) => {
      const out = [];
      for (let y = y0 + dy * gap, row = 0; y < y1; y += gap * .866, row++)
        for (let x = x0 + (dx + (row % 2) / 2) * gap; x < x1; x += gap) if (inside(shape, x, y)) out.push([x, y]);
      return out;
    };
    let low = 1, high = 90;
    for (let i = 0; i < 14; i++) { const mid = (low + high) / 2; if (grid(mid, .5, .5).length >= want) low = mid; else high = mid; }
    let best = grid(low, .5, .5);
    for (let i = 0; i < 12 && best.length > want; i++) {
      const g = grid(low, rand(), rand());
      if (g.length >= want && g.length < best.length) best = g;
    }
    return shuffle(best, rand).slice(0, want);
  }

  function build(counties) {
    const rand = seeded(11), dots = [];
    counties.forEach((c, county) => {
      const want = Math.round(c.households * c.renterShare / SIZE);
      fill(outline(c), want, rand).forEach(([x, y], i) => {
        // Walk evenly through the county's examples, from least to most squeezed.
        const at = (i + .5) / want * EXAMPLES, example = Math.floor(at);
        dots.push({ x, y, county, house: county * EXAMPLES + example, part: at - example });
      });
    });
    const order = shuffle(dots.map((_, i) => i), rand);
    order.forEach((i, place) => { dots[i].turn = (place + .5) / dots.length; });
    return dots;
  }

  // The color of every dot, straight from the model's results.
  // If aid reaches only part of an example household, only that part of its dots change.
  function states(dots, result, model) {
    return Uint8Array.from(dots, d => {
      const h = result.after[d.house], ratio = h.rent * 12 / h.income;
      if (h.aided && d.part < h.aided / h.weight) return AID;
      return ratio > model.SEVERE ? HALF : REST;
    });
  }

  // Exact counts from the model for the same three groups.
  const groups = r => [r.renters - r.severe - r.aided, r.severe, r.aided];

  /* ---- Drawing ---- */
  const BOX = { x: -6, y: -6, w: 612, h: 768 };
  const RADIUS = [3.7, 4.5, 4.5]; // map units. Bigger dots back up the colors.

  function create(canvas, counties, dots) {
    const ctx = canvas.getContext("2d");
    const shapes = counties.map(c => new Path2D(c.d));
    let w = 0, h = 0, ratio = 1, ink = {};

    function readColors() {
      const probe = getComputedStyle(canvas), get = n => probe.getPropertyValue(n).trim();
      const dark = matchMedia("(prefers-color-scheme: dark)").matches;
      const pick = v => { const m = v.match(/light-dark\(([^,]+),([^)]+)\)/); return m ? m[dark ? 2 : 1].trim() : v; };
      ink = { dots: ["--rest", "--half", "--aid"].map(n => pick(get(n))), line: pick(get("--line")), ink: pick(get("--ink")), bg: pick(get("--bg")) };
    }
    function measure() {
      const r = canvas.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1);
      if (!r.width || !r.height) return false;
      w = canvas.clientWidth; h = canvas.clientHeight; ratio = d;
      const cw = Math.round(w * d), ch = Math.round(h * d);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      return true;
    }
    // A view says which map point (cx, cy) sits at which screen point (sx, sy), and the zoom k.
    const fit = (l = 0, t = 0, fw = w, fh = h) => {
      const k = Math.min(fw / BOX.w, fh / BOX.h);
      return { cx: BOX.x + BOX.w / 2, cy: BOX.y + BOX.h / 2, sx: l + fw / 2, sy: t + fh / 2, k };
    };

    // Blend two #rrggbb colors.
    const blend = (a, b, t) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, "0")).join("");

    // o: plain (1 = dots not sorted yet, drawn in the text color), shown (color per dot), view, names, only (one dot), others (how visible the rest are)
    function draw(o) {
      const v = o.view || fit(), k = v.k, ox = v.sx - v.cx * k, oy = v.sy - v.cy * k;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const others = o.others ?? 1;
      if (others > 0) {
        ctx.setTransform(ratio * k, 0, 0, ratio * k, ratio * ox, ratio * oy);
        ctx.strokeStyle = ink.line; ctx.lineWidth = Math.min(1.6 / k, 2.6);
        ctx.globalAlpha = others;
        shapes.forEach(s => ctx.stroke(s));
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      const paint = (test, alpha) => {
        if (alpha <= .01) return;
        ctx.globalAlpha = alpha;
        for (let s = 0; s < 3; s++) {
          const r = RADIUS[s] * k, small = r * ratio < 1.4;
          ctx.fillStyle = s === REST && o.plain ? blend(ink.dots[REST], ink.ink, o.plain) : ink.dots[s];
          ctx.beginPath();
          for (let i = 0; i < dots.length; i++) {
            if (o.shown[i] !== s || !test(i)) continue;
            const x = dots[i].x * k + ox, y = dots[i].y * k + oy;
            if (x < -r || y < -r || x > w + r || y > h + r) continue;
            if (small) ctx.rect(x - r, y - r, 2 * r, 2 * r);
            else { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832); }
          }
          ctx.fill();
        }
      };
      if (o.only !== undefined && others < 1) { paint(i => i !== o.only, others); paint(i => i === o.only, 1); }
      else paint(() => true, 1);
      ctx.globalAlpha = 1;
      if (o.names) {
        ctx.font = `600 ${Math.max(13, Math.min(17, 26 * k))}px "Barlow Condensed","Arial Narrow",sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"; ctx.lineWidth = 8;
        ctx.strokeStyle = ink.bg; ctx.fillStyle = ink.ink;
        counties.forEach(c => { const x = c.x * k + ox, y = c.y * k + oy; ctx.strokeText(c.name, x, y); ctx.fillText(c.name, x, y); });
      }
    }
    readColors(); measure();
    return { draw, fit, measure, readColors, size: () => ({ w, h }) };
  }

  return { SIZE, REST, HALF, AID, RADIUS, outline, inside, build, states, groups, create };
})();
if (typeof module !== "undefined") module.exports = Dots;
