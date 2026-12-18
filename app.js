(() => {
  const $ = (id) => document.getElementById(id);
  const paths = {
    search: "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6",
    layers: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
    down: "M6 9l6 6 6-6",
    reset: "M3 5v6h6M3 11a9 9 0 1 1 2 7",
    date: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
    moon: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
    sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4",
    db: "M3 6a9 4 0 1 0 18 0 9 4 0 1 0-18 0v12a9 4 0 0 0 18 0V6M3 12a9 4 0 0 0 18 0",
    requests: "M2 12h5l3-9 4 18 3-9h5",
    rate: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 7v6m0 4v.1",
    cost: "M16 7c0-4-9-4-9 1 0 5 10 2 10 7 0 5-10 5-10 1M12 2v20",
    warn: "M10 4Q12 1 14 4L22 18Q23 21 20 21H4Q1 21 2 18ZM12 9v5m0 3v.1",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.1",
    chart: "M3 3v18h18M6 15l5-6 4 3 6-8",
  };
  const icon = (k) =>
    `<svg width="17" height="17" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
  document
    .querySelectorAll("i")
    .forEach((i) => (i.innerHTML = icon(i.dataset.icon)));
  const root = document.documentElement;
  function theme() {
    const dark = root.dataset.theme === "dark";
    $("theme").innerHTML = icon(dark ? "sun" : "moon");
    $("theme").ariaLabel = "Switch to " + (dark ? "light" : "dark") + " theme";
  }
  theme();
  $("theme").onclick = () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.theme = root.dataset.theme;
    } catch {}
    theme();
  };
  const out = $("output"),
    from = $("start"),
    to = $("end"),
    service = $("service"),
    query = $("query");
  const safe = (s) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
  const date = (d) =>
    new Date(d + "T00:00:00Z").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  const period = (days) =>
    days.length === 1
      ? date(days[0])
      : date(days[0]) + " – " + date(days.at(-1));
  const metrics = { requests: "Requests", rate: "Error rate", cost: "Spend" };
  const labels = {
    requests: "Total requests",
    rate: "Error rate",
    cost: "Known spend",
  };
  const help = {
    requests: "Sum of reported requests. Missing service-days are excluded.",
    rate: "Total errors divided by total requests, as a percentage.",
    cost: "Sum of reported non-negative charges in USD. Missing prices are excluded.",
  };
  const fmt = (k, n) =>
    n == null
      ? "—"
      : k === "rate"
        ? n.toFixed(3) + "%"
        : n.toLocaleString(
            "en-US",
            k === "cost" ? { style: "currency", currency: "USD" } : {},
          );
  const tone = (d) => (d > 0 ? "bad" : d < 0 ? "good" : "");
  const delta = (d) =>
    d == null
      ? "—"
      : (d > 0 ? "↑ +" : d < 0 ? "↓ " : "") + d.toFixed(3) + " pp";
  const partial = (r, k) => (k === "cost" ? r.unpriced : r.partial);
  let serial = 0;
  function plot(days, k, large = false) {
    const values = days.map((r) => r[k]),
      valid = values.filter((v) => v != null);
    if (!valid.length) return '<span class="muted">No data</span>';
    const low = Math.min(...valid),
      high = Math.max(...valid);
    const span = high - low || high * 0.1 || 1;
    const step = 10 ** Math.floor(Math.log10(span / 4));
    const tick = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15]
      .map((n) => n * step)
      .find((n) => Math.floor(low / n) * n + 4 * n >= high);
    const min = large
      ? Math.max(
          0,
          Math.floor(low / tick) * tick - (high === low ? 2 * tick : 0),
        )
      : low - span * 0.12;
    const max = large ? min + 4 * tick : high + span * 0.12;
    const x = (i) => (days.length === 1 ? 50 : (i * 100) / (days.length - 1)),
      y = (v) => (100 * (max - v)) / (max - min);
    const id = "fill" + serial++;
    let lines = "",
      segment = [];
    function flush() {
      if (!segment.length) return;
      const path = "M" + segment.join(" L");
      lines += `<path d="${path} V100 H${segment[0].split(" ")[0]}Z" fill="url(#${id})"/><path d="${path}" vector-effect="non-scaling-stroke" fill="none" stroke="currentColor" stroke-width="${large ? 2.6 : 1.9}" stroke-linejoin="round"/>`;
      segment = [];
    }
    values.forEach((v, i) =>
      v == null ? flush() : segment.push(x(i) + " " + y(v)),
    );
    flush();
    const axis = (v) =>
      (k === "cost" ? "$" : "") +
      Number((v / (v >= 1e6 ? 1e6 : v >= 1000 ? 1000 : 1)).toPrecision(6)) +
      (k === "rate" ? "%" : v >= 1e6 ? "M" : v >= 1000 ? "k" : "");
    const summary =
      metrics[k] +
      " · " +
      period(days) +
      ", " +
      fmt(k, low) +
      " to " +
      fmt(k, high) +
      ". Use arrow keys for daily values.";
    return `<div class="plot ${large ? "large" : ""}" role="slider" tabindex="0" aria-label="${summary}" aria-valuemin="1" aria-valuemax="${days.length}" aria-valuenow="1">
${large ? Array.from({ length: 5 }, (_, i) => `<div class="grid" style="top:${i * 25}%"><span>${axis(max - i * tick)}</span></div>`).join("") : ""}
<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".2"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>${lines}</svg>
${days.map((r, i) => `<span data-value="${date(r.date)} · ${fmt(k, r[k])}${r[k] == null ? " unavailable" : partial(r, k) ? " (partial)" : ""}" style="left:${x(i)}%;top:${r[k] == null ? 100 : y(r[k])}%" class="point ${r[k] == null ? "gap" : partial(r, k) ? "partial" : i === days.length - 1 || (values[i - 1] == null && values[i + 1] == null) ? "end" : ""}"></span>`).join("")}
<div class="cross"><b></b></div></div>`;
  }
  function bindPlots() {
    out.querySelectorAll(".plot").forEach((el) => {
      const points = [...el.querySelectorAll(".point")],
        cross = el.querySelector(".cross");
      let index = 0;
      function show(i) {
        index = Math.max(0, Math.min(i, points.length - 1));
        const p = points[index];
        el.querySelector(".active")?.classList.remove("active");
        p.classList.add("active");
        cross.style.left = p.style.left;
        cross.firstChild.textContent = el.ariaValueText = p.dataset.value;
        el.ariaValueNow = index + 1;
        const pos = cross.getBoundingClientRect().left,
          w = cross.firstChild.offsetWidth;
        cross.firstChild.style.left =
          Math.min(innerWidth - pos - w - 12, Math.max(12 - pos, -w / 2)) +
          "px";
      }
      el.ariaValueText = points[0].dataset.value;
      el.onpointerdown = el.onpointermove = (e) => {
        if (e.type === "pointerdown") el.focus({ preventScroll: true });
        const box = el.getBoundingClientRect();
        show(
          Math.round(
            ((e.clientX - box.left) / box.width) * (points.length - 1),
          ),
        );
      };
      el.onfocus = () => show(index);
      el.onmouseenter = () => show(index);
      el.onkeydown = (e) => {
        if (e.key === "Escape") el.blur();
        if (
          ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(e.key)
        ) {
          e.preventDefault();
          show(index + (["ArrowRight", "ArrowUp"].includes(e.key) ? 1 : -1));
        }
      };
      if (el.classList.contains("large")) {
        const axis = () => {
          el.querySelectorAll("small").forEach((n) => n.remove());
          const count = Math.min(
            points.length,
            Math.max(2, Math.floor(el.clientWidth / 95) + 1),
          );
          for (let j = 0; j < count; j++) {
            const p =
              points[
                Math.round((j * (points.length - 1)) / Math.max(1, count - 1))
              ];
            const label = document.createElement("small");
            label.style.left = p.style.left;
            label.textContent = p.dataset.value.split(" ·")[0];
            el.append(label);
          }
        };
        axis();
        window.onresize = axis;
      }
    });
  }
  function card(m, k) {
    const { total: t, previous: p, expected, count } = m;
    const context = {
      requests: count + " of " + expected + " service-days",
      rate: fmt("", t.errors) + " errors",
      cost:
        t.priced === expected
          ? "All charges reported"
          : t.priced + " of " + expected + " priced · Partial",
    };
    let compare = m.hasHistory ? "Incomplete coverage" : "No prior period";
    if (p) {
      const diff = t[k] - p[k];
      compare =
        k === "cost" && (p.priced < expected || t.priced < expected)
          ? "Incomplete pricing"
          : k === "rate"
            ? `<span class="${tone(diff)}">${delta(diff)}</span> vs prior`
            : p[k]
              ? (diff > 0 ? "↑ " : diff < 0 ? "↓ " : "") +
                Math.abs((100 * diff) / p[k]).toFixed(2) +
                "% vs prior"
              : "No baseline";
    }
    return `<article class="${k}"><h2><i>${icon(k)}</i>${labels[k]}<button class="hint" aria-label="${help[k]}">${icon("info")}<span role="tooltip">${help[k]}</span></button></h2>
<strong>${fmt(k, t[k])}</strong><div class="sub">${context[k]}</div><small>${compare}</small>${plot(m.daily, k)}</article>`;
  }
  function insight(groups, dates) {
    const top = groups
      .filter((g) => g.delta > 0)
      .sort((a, b) => b.delta - a.delta)[0];
    if (!top)
      return `<aside>${icon("info")}${groups.some((g) => g.trend) ? "No error rate increase among services with complete periods." : "Insufficient data for two complete comparison periods."}</aside>`;
    const { before, after, n } = top.trend;
    return `<aside class="warning">${icon("warn")}<div><b>Needs attention</b><div><strong>${safe(top.name)}</strong> error rate rose from <b>${fmt("rate", before)}</b> to <b>${fmt("rate", after)}</b> (+${top.delta.toFixed(3)} pp) · ${period(dates.slice(-2 * n, -n))} → ${period(dates.slice(-n))}</div></div>${service.value ? "" : `<button data-name="${safe(top.name)}">View service ${icon("arrow")}</button>`}</aside>`;
  }
  const columns = {
    name: "Service",
    region: "Region",
    requests: "Requests",
    errors: "Errors",
    rate: "Error rate",
    daily: "Daily trend",
    delta: "Change",
    cost: "Known spend",
  };
  function init({ rows, notes }, report) {
    const all = [...new Set(rows.map((r) => r.date))].sort();
    const names = [...new Set(rows.map((r) => r.service))].sort();
    $("snapshot").innerHTML =
      icon("date") + period(all) + ", " + all[0].slice(0, 4);
    $("quality").innerHTML =
      icon("db") + "Data quality <b>" + notes.length + "</b>";
    $("quality").disabled = $("filters").disabled = false;
    $("notes").querySelector("ul").innerHTML = notes
      .map((n) => "<li>" + safe(n) + "</li>")
      .join("");
    names.forEach((n) => service.add(new Option(n, n)));
    from.min = to.min = from.value = all[0];
    from.max = to.max = to.value = all.at(-1);
    let metric = "requests",
      sort = "rate",
      dir = -1;
    $("picker").addEventListener("beforetoggle", (e) => {
      if (e.newState === "open") {
        const box = $("range").getBoundingClientRect();
        $("picker").style.top =
          Math.max(8, Math.min(innerHeight - 380, box.bottom + 6)) + "px";
      }
    });
    const presets = [7, 14, 30].filter((n) => n <= all.length);
    $("presets").innerHTML = presets
      .map((n) => `<button data-n="${n}">Last ${n} days</button>`)
      .join("");
    $("presets").onclick = (e) => {
      if (!e.target.dataset.n) return;
      from.value = all.at(-Number(e.target.dataset.n));
      to.value = to.max;
      $("picker").hidePopover();
      render();
    };
    function reset() {
      query.value = service.value = "";
      from.value = from.min;
      to.value = to.max;
      render();
    }
    $("reset").onclick = reset;
    for (const control of [query, service, from, to])
      control.oninput = () => render();
    function table({ groups, dates }) {
      const field = (g) => (sort === "daily" ? g.daily.at(-1).rate : g[sort]);
      groups.sort((a, b) => {
        const x = field(a),
          y = field(b);
        return x == null
          ? Number(y != null)
          : y == null
            ? -1
            : dir * (typeof x === "string" ? x.localeCompare(y) : x - y);
      });
      const n = Math.min(7, Math.floor(dates.length / 2));
      return `<section class="breakdown"><div class="heading"><h2>Service breakdown <em>${groups.length}</em></h2>
 <select aria-label="Sort services" id="mobileSort">${Object.entries(columns)
   .map(([k, v]) =>
     [1, -1]
       .map(
         (d) =>
           `<option value="${k}:${d}" ${sort === k && d === dir ? "selected" : ""}>${v} ${d === 1 ? "↑" : "↓"}</option>`,
       )
       .join(""),
   )
   .join("")}</select></div>
 <table><thead><tr>${Object.entries(columns)
   .map(
     ([k, v]) =>
       `<th aria-sort="${sort !== k ? "none" : dir === 1 ? "ascending" : "descending"}"><button data-sort="${k}" ${k === "daily" ? 'title="Sort by final daily error rate"' : ""}>${v} <span>${sort !== k ? "↕" : dir === 1 ? "↑" : "↓"}</span></button></th>`,
   )
   .join("")}</tr></thead><tbody>
 ${groups
   .map((g) => {
     const cells = [
       `<button data-name="${safe(g.name)}">${safe(g.name)}</button>${g.days < dates.length ? `<small>${g.days}/${dates.length} days</small>` : ""}`,
       safe(g.region),
       g.days ? fmt("", g.requests) : "—",
       g.days ? fmt("", g.errors) : "—",
       "<b>" + fmt("rate", g.rate) + "</b>",
       plot(g.daily, "rate"),
       `<span class="${tone(g.delta)}">${delta(g.delta)}</span>`,
       fmt("cost", g.cost) +
         (g.priced < dates.length ? " <small>Partial</small>" : ""),
     ];
     return (
       "<tr>" +
       cells
         .map(
           (v, i) => `<td data-label="${Object.values(columns)[i]}">${v}</td>`,
         )
         .join("") +
       "</tr>"
     );
   })
   .join(
     "",
   )}</tbody></table><footer>Daily error rates use individual scales. ${n ? "Change compares the last " + n + " day" + (n === 1 ? "" : "s") + " with the preceding " + n + " in percentage points." : "Select at least two days to compare."} A dash means unavailable.</footer></section>`;
    }
    function render(focus) {
      window.onresize = null;
      const valid =
        from.value &&
        to.value &&
        from.value <= to.value &&
        from.validity.valid &&
        to.validity.valid;
      const m = report(
        rows,
        all,
        from.value,
        to.value,
        service.value,
        query.value,
      );
      const { groups, dates, daily } = m;
      const preset = presets.find(
        (n) => to.value === to.max && dates.length === n,
      );
      $("range").innerHTML =
        icon("date") +
        (valid
          ? preset
            ? "Last " + preset + " days"
            : period(dates)
          : "Invalid range") +
        icon("down");
      $("range").classList.toggle(
        "filtered",
        from.value !== from.min || to.value !== to.max,
      );
      for (const b of $("presets").children)
        b.ariaPressed = String(+b.dataset.n === preset);
      service.parentNode.classList.toggle("filtered", !!service.value);
      query.parentNode.classList.toggle("filtered", !!query.value);
      from.ariaInvalid = to.ariaInvalid = String(!valid);
      const msg = !valid
        ? "Choose dates within the dataset, with the start on or before the end."
        : !groups.length
          ? "No matching services or regions"
          : !m.count
            ? "No records for this selection"
            : "";
      $("status").textContent =
        msg ||
        groups.length +
          " services, " +
          dates.length +
          " days, " +
          fmt("", m.total.requests) +
          " requests";
      if (msg) {
        out.innerHTML = `<section class="empty">${icon("search")}<h2>${msg}</h2><button id="clear">Clear filters</button></section>`;
        $("clear").onclick = reset;
        return;
      }
      out.innerHTML = `<div class="cards">${Object.keys(metrics)
        .map((k) => card(m, k))
        .join("")}</div>
 ${insight(groups, dates)}
 <section class="analytics ${metric}"><div class="heading"><h2>${icon("chart")} Usage trends</h2><div class="tabs">${Object.entries(
   metrics,
 )
   .map(
     ([k, v]) =>
       `<button data-metric="${k}" aria-pressed="${k === metric}">${v}</button>`,
   )
   .join("")}</div></div>
 ${plot(daily, metric, true)}
 ${daily.some((r) => partial(r, metric)) ? '<div class="legend">Amber marks partial or missing data</div>' : ""}</section>${table(m)}`;
      bindPlots();
      $("mobileSort").onchange = (e) => {
        const [k, d] = e.target.value.split(":");
        sort = k;
        dir = +d;
        render("#mobileSort");
      };
      if (focus) out.querySelector(focus)?.focus({ preventScroll: true });
    }
    out.onclick = (e) => {
      const b =
        e.target.closest("button") ||
        (!e.target.closest(".plot") &&
          e.target.closest("tbody tr")?.querySelector("button"));
      if (!b) return;
      const { name, metric: k, sort: s } = b.dataset;
      if (name) {
        service.value = name;
        render();
        service.focus();
        service.scrollIntoView({ block: "nearest" });
      }
      if (k) {
        metric = k;
        render('[data-metric="' + k + '"]');
      }
      if (s) {
        dir = sort === s ? -dir : ["name", "region"].includes(s) ? 1 : -1;
        sort = s;
        render('[data-sort="' + s + '"]');
      }
    };
    render();
  }
  async function start() {
    out.innerHTML = '<div class="loading" role="status">Loading usage…</div>';
    try {
      if (location.protocol === "file:") {
        await new Promise((resolve, reject) => {
          const s = document.createElement("script");
          s.onload = resolve;
          s.onerror = reject;
          s.src = "./offline.js";
          document.head.append(s);
        });
        init(window.snapshot.data, window.snapshot.report);
      } else {
        const { report } = await import("./usage.mjs");
        const res = await fetch("/api/usage");
        if (!res.ok) throw Error(res.status);
        init(await res.json(), report);
      }
    } catch (error) {
      console.error(error);
      out.innerHTML = `<section class="empty">${icon("warn")}<h2>Usage data unavailable</h2><p>Check the server or extract all preview files.</p><button id="retry">Retry</button></section>`;
      $("retry").onclick = start;
    }
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.activeElement.matches(".hint"))
      document.activeElement.blur();
  });
  start();
})();
