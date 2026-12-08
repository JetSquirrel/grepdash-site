/* The GrepDash window on the product page: three demos on bundled sample
 * data. No network requests, no storage. Without JavaScript the HTML shows
 * each demo's first state; with reduced motion nothing animates.
 *
 * Button labels, step titles and messages are the app's own (GrepDash
 * src/pages and src/lib/workflow.ts), so what the page shows is what the app
 * says. Prose around the demo is localized in the HTML; the app is English. */
(() => {
  const app = document.querySelector('[data-app]');
  if (!app) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = app) => root.querySelector(sel);
  const $$ = (sel, root = app) => [...root.querySelectorAll(sel)];
  const el = (tag, attrs = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else node.setAttribute(k, v);
    }
    node.append(...children);
    return node;
  };
  const svg = (tag, attrs = {}) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    return node;
  };
  const announce = (text) => {
    const live = $('[data-announce]');
    if (live) live.textContent = text;
  };

  /* ---- Tabs: which demo the window shows -------------------------------- */

  const tabs = $$('[data-demo-tab]', document);
  const captions = $$('[data-caption]', document);
  const select = (name, focus = false) => {
    for (const tab of tabs) {
      const on = tab.dataset.demoTab === name;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focus) tab.focus();
    }
    for (const pane of $$('[data-pane]')) pane.hidden = pane.dataset.pane !== name;
    for (const caption of captions) caption.hidden = caption.dataset.caption !== name;
    for (const item of $$('[data-nav]')) item.classList.toggle('on', item.dataset.nav === ({ dash: 'dashboards', task: 'tasks', mcp: 'mcp' })[name]);
    $('[data-title]').textContent = ({ dash: 'Service overview', task: 'Start a task', mcp: '' })[name];
    app.dataset.showing = name;
    $('[data-chrome]').textContent = name === 'mcp' ? 'Terminal' : 'GrepDash';
    if (name === 'mcp') mcp.start();
  };
  for (const tab of tabs) {
    tab.addEventListener('click', () => select(tab.dataset.demoTab));
    tab.addEventListener('keydown', (event) => {
      const i = tabs.indexOf(tab);
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      select(tabs[(i + step + tabs.length) % tabs.length].dataset.demoTab, true);
    });
  }

  /* ---- Sample data: an hour of three hosts, one minute apart ------------- */

  // A small deterministic generator, so every visit draws the same hour.
  let seed = 20261208;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const MINUTES = 60;
  const HOSTS = ['web-1', 'web-2', 'web-3'];
  const COLORS = ['var(--a-c1)', 'var(--a-c2)', 'var(--a-c3)'];
  const cpu = {};
  const p99 = { 'web-1': 182, 'web-2': 204, 'web-3': 318 };
  const requests = { 'web-1': 1840, 'web-2': 1710, 'web-3': 2260 };
  const errorRate = { 'web-1': 0.4, 'web-2': 0.6, 'web-3': 2.9 };
  HOSTS.forEach((host, h) => {
    const base = [38, 31, 44][h];
    cpu[host] = Array.from({ length: MINUTES }, (_, m) => {
      const wave = Math.sin((m + h * 9) / 7) * 4;
      // web-3's deploy at minute 41: a climb, then it settles higher.
      const spike = host === 'web-3' && m >= 41 ? Math.min(m - 40, 6) * 5 * Math.exp(-(m - 47) * (m > 47 ? 0.12 : 0)) + 6 : 0;
      return Math.round((base + wave + rand() * 5 + spike) * 10) / 10;
    });
  });
  const LOGS = [
    ['09:58:12', 'error', 'web-3', 'POST /api/orders 500: db timeout after 3000ms'],
    ['09:57:40', 'warn', 'web-3', 'queue depth 1200 above threshold'],
    ['09:55:03', 'error', 'web-1', 'GET /api/cart 502: upstream reset'],
    ['09:51:27', 'warn', 'web-2', 'slow query 812ms: SELECT … FROM orders'],
    ['09:49:55', 'error', 'web-3', 'POST /api/orders 500: db timeout after 3000ms'],
  ];

  /* ---- Dashboards: Graph (drag panels) or Code (the HCL), in step ------- */

  const dash = $('[data-pane="dash"]');
  const board = $('.dash', dash);
  const editor = $('[data-editor]', dash);
  const panels = $('[data-panels]', dash);
  const chosen = new Set(HOSTS);
  const added = new Set();

  // Highlight one line of HCL: keywords that open blocks, strings, numbers,
  // comments. Enough for the sample; the app has a real HCL editor.
  const highlight = (line) => {
    const out = [];
    const re = /(#.*$)|("(?:[^"\\]|\\.)*")|\b(dashboard|variable|row|panel|query|builder)\b(?=\s*["{])|(\b\d+(?:\.\d+)?\b)/g;
    let last = 0;
    for (let m; (m = re.exec(line)); ) {
      out.push(document.createTextNode(line.slice(last, m.index)));
      const cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : 'n';
      out.push(el('span', { class: cls, text: m[0] }));
      last = re.lastIndex;
    }
    out.push(document.createTextNode(line.slice(last)));
    return out;
  };

  // The HCL as parts: the lines before the row's panels, each panel's block by
  // its name, and the lines after. Moving a panel moves its block, as the app
  // does: the rest of the file stays as written.
  const source = editor.textContent.replace(/^\n/, '').replace(/\s+$/, '').split('\n');
  const rowAt = source.findIndex((l) => /^\s*row\s/.test(l));
  const prefix = source.slice(0, rowAt + 1);
  const suffix = source.slice(-2);
  const blocks = {};
  let layout = [];
  for (const chunk of source.slice(rowAt + 1, -2).join('\n').split(/\n\s*\n/)) {
    const name = /panel\s+"([^"]+)"/.exec(chunk)?.[1];
    if (!name) continue;
    blocks[name] = chunk.split('\n');
    layout.push(name);
  }
  const hcl = () => [...prefix, ...layout.flatMap((k, i) => (i ? ['', ...blocks[k]] : blocks[k])), ...suffix];
  let fresh = null; // the block to highlight
  const renderEditor = () => {
    const lines = hcl();
    let from = -1;
    let to = -1;
    if (fresh) {
      from = lines.findIndex((l) => l.includes(`panel "${fresh}"`));
      to = from + blocks[fresh].length - 1;
    }
    editor.replaceChildren(...lines.map((line, i) => el('span', { class: `ln${i >= from && i <= to && from >= 0 ? ' new' : ''}` }, ...highlight(line || ' '))));
    const first = editor.querySelector('.ln.new');
    if (first && board.dataset.view === 'code') first.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  };

  const BLOCKS = {
    errors: [
      '    panel "error-rate" {',
      '      type       = "stat"',
      '      width      = 6',
      '      unit       = "%"',
      '      thresholds = [{ value = 1, color = "#e34948" }]',
      '      promql     = "max(error_ratio{host=~\\"$host\\"}) * 100"',
      '    }',
    ],
    requests: [
      '    panel "requests" {',
      '      type   = "bar"',
      '      width  = 18',
      '      promql = "sum by (host) (increase(http_requests_total{host=~\\"$host\\"}[1h]))"',
      '    }',
    ],
    builder: [
      '    panel "p99-trend" {',
      '      type  = "timeseries"',
      '      width = 24',
      '      builder {',
      '        table      = "http_latency"',
      '        aggregates = ["p99(latency_ms) as p99"]',
      '        group_by   = ["host"]',
      '        filters    = [{ column = "host", op = "=", value = "$host" }]',
      '      }',
      '    }',
    ],
  };
  const NAMES = { errors: 'error-rate', requests: 'requests', builder: 'p99-trend' };
  const TITLES = { p99: 'p99 latency' };
  const titleOf = (name) => TITLES[name] ?? name;

  const addBlock = (kind) => {
    if (added.has(kind)) return;
    added.add(kind);
    const name = NAMES[kind];
    blocks[name] = BLOCKS[kind];
    layout.push(name);
    fresh = name;
    renderEditor();
    renderPanels(name);
    const item = $(`[data-add="${kind}"]`, dash);
    if (item) item.disabled = true;
    announce(`Added the ${item?.textContent ?? kind} to the dashboard and its HCL.`);
  };

  const hosts = () => HOSTS.filter((h) => chosen.has(h));

  // A time series panel: one path per host, a cursor and a tooltip on hover.
  const lineChart = (seriesOf, opts = {}) => {
    const W = 400;
    const H = 112;
    const pad = 4;
    const all = hosts().flatMap((h) => seriesOf(h));
    const max = Math.max(10, ...all) * 1.1;
    const x = (i) => pad + (i / (MINUTES - 1)) * (W - 2 * pad);
    const y = (v) => H - pad - (v / max) * (H - 2 * pad);
    const chart = svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': opts.label ?? '' });
    const grid = svg('g', { class: 'grid' });
    for (const f of [0.25, 0.5, 0.75]) grid.append(svg('line', { x1: 0, x2: W, y1: H * f, y2: H * f, 'vector-effect': 'non-scaling-stroke' }));
    chart.append(grid);
    const series = svg('g', { class: 'series' });
    for (const h of hosts()) {
      const d = seriesOf(h).map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
      series.append(svg('path', { d, stroke: COLORS[HOSTS.indexOf(h)], 'vector-effect': 'non-scaling-stroke' }));
    }
    chart.append(series);
    const cursor = svg('g', { class: 'cursor', visibility: 'hidden' });
    const cl = svg('line', { y1: 0, y2: H, 'vector-effect': 'non-scaling-stroke' });
    cursor.append(cl);
    chart.append(cursor);
    const wrap = el('div', { style: 'position:relative' }, chart);
    const tip = el('div', { class: 'tip', hidden: '' });
    wrap.append(tip);
    const move = (clientX) => {
      const box = chart.getBoundingClientRect();
      const i = Math.max(0, Math.min(MINUTES - 1, Math.round(((clientX - box.left) / box.width) * (MINUTES - 1))));
      const px = (x(i) / W) * box.width;
      cl.setAttribute('x1', x(i));
      cl.setAttribute('x2', x(i));
      cursor.setAttribute('visibility', 'visible');
      const minute = `09:${String(i).padStart(2, '0')}`;
      tip.textContent = `${minute}  ${hosts().map((h) => `${h} ${seriesOf(h)[i]}${opts.unit ?? ''}`).join('  ')}`;
      tip.style.left = `${Math.min(Math.max(px, 90), box.width - 90)}px`;
      tip.style.top = '0px';
      tip.hidden = false;
    };
    chart.addEventListener('pointermove', (e) => move(e.clientX));
    chart.addEventListener('pointerleave', () => {
      cursor.setAttribute('visibility', 'hidden');
      tip.hidden = true;
    });
    return wrap;
  };
  const legend = (valueOf) =>
    el('div', { class: 'legend' }, ...hosts().map((h) => el('span', {}, el('i', { style: `background:${COLORS[HOSTS.indexOf(h)]}` }), h, el('b', { text: valueOf(h) }))));

  // Six dots, as the app's grip icon.
  const gripIcon = () => {
    const icon = svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
    for (const cx of [9, 15]) for (const cy of [6, 12, 18]) icon.append(svg('circle', { cx, cy, r: 1.6 }));
    return icon;
  };
  const panel = (name, width, ...body) => {
    const grip = el('button', {
      type: 'button',
      class: 'grip',
      'data-grip': name,
      'aria-label': `Move ${titleOf(name)}`,
      title: 'Drag to move; Alt+Left and Alt+Right move it one place',
    }, gripIcon());
    return el('div', { class: `panel ${width}`, 'data-panel': name }, el('div', { class: 'panel-head' }, el('h5', { text: titleOf(name) }), grip), ...body);
  };

  const drawPanel = (name) => {
    const list = hosts();
    if (name === 'p99') {
      const worst = list.length ? Math.max(...list.map((h) => p99[h])) : 0;
      return panel(name, 'w6',
        el('div', { class: `stat-value${worst > 250 ? ' bad' : ''}` }, list.length ? String(worst) : '–', el('small', { text: 'ms' })),
        el('div', { class: 'sub', text: worst > 250 ? 'Above 250 ms' : 'Under 250 ms' }));
    }
    if (name === 'cpu') return panel(name, 'w18', lineChart((h) => cpu[h], { unit: '%', label: 'CPU by host over the last hour' }), legend((h) => `${cpu[h][MINUTES - 1]}%`));
    if (name === 'errors') {
      const lines = LOGS.filter(([, , host]) => chosen.has(host));
      return panel(name, 'w24',
        el('div', { class: 'loglines' }, ...(lines.length
          ? lines.map(([t, lv, host, msg]) => el('div', {}, el('time', { text: t }), el('span', { class: `lv ${lv}`, text: lv }), `${host}  ${msg}`))
          : [el('div', { class: 'sub', text: 'No rows for the chosen hosts.' })])));
    }
    if (name === 'error-rate') {
      const rate = list.length ? Math.max(...list.map((h) => errorRate[h])) : 0;
      return panel(name, 'w6',
        el('div', { class: `stat-value${rate > 1 ? ' bad' : ''}` }, rate.toFixed(1), el('small', { text: '%' })),
        el('div', { class: 'sub', text: rate > 1 ? 'Above 1 %' : 'Under 1 %' }));
    }
    if (name === 'requests') {
      const W = 400;
      const H = 90;
      const max = Math.max(...HOSTS.map((h) => requests[h]));
      const chart = svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': 'Requests per host in the last hour', style: 'height:90px' });
      const bars = svg('g', { class: 'bars' });
      list.forEach((h, i) => {
        const bw = W / Math.max(list.length, 1) - 24;
        const bh = (requests[h] / max) * (H - 8);
        bars.append(svg('rect', { x: i * (W / list.length) + 12, y: H - bh, width: bw, height: bh, fill: COLORS[HOSTS.indexOf(h)] }));
      });
      chart.append(bars);
      return panel(name, 'w18', chart, legend((h) => requests[h].toLocaleString('en')));
    }
    return panel(name, 'w24',
      lineChart((h) => cpu[h].map((v) => Math.round(p99[h] * (0.7 + v / 160))), { unit: ' ms', label: 'p99 latency by host over the last hour' }),
      legend((h) => `${p99[h]} ms`));
  };

  // The panels in the order their blocks have in the HCL.
  const renderPanels = (highlighted) => {
    panels.replaceChildren(...layout.map(drawPanel));
    if (highlighted) {
      const node = $(`[data-panel="${highlighted}"]`, panels);
      node?.classList.add('new');
      node?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  // ---- Moving panels: drag a grip, or Alt+arrows on it; Undo steps back.
  const undoButton = $('[data-undo]', dash);
  const history = [];
  const move = (name, next) => {
    if (next.join() === layout.join()) return;
    history.push(layout);
    layout = next;
    fresh = name;
    undoButton.disabled = false;
    renderEditor();
    renderPanels(name);
    $(`[data-grip="${name}"]`, panels)?.focus();
    toast('dash', `Moved ${titleOf(name)}`, '');
  };
  const without = (name) => layout.filter((k) => k !== name);
  const step = (name, dir) => {
    const i = layout.indexOf(name);
    const j = i + dir;
    if (j < 0 || j >= layout.length) return;
    const next = without(name);
    next.splice(j, 0, name);
    move(name, next);
  };
  undoButton.addEventListener('click', () => {
    const previous = history.pop();
    if (!previous) return;
    // Back to the order before the last move; a panel added since stays, at the end.
    layout = [...previous, ...layout.filter((k) => !previous.includes(k))];
    fresh = null;
    undoButton.disabled = !history.length;
    renderEditor();
    renderPanels();
    announce('Undid the last layout change.');
  });

  // Where a panel dropped at (x, y) goes: before the panel under (or nearest
  // to) the pointer when on its left half, else after it.
  const dropTarget = (name, x, y) => {
    let best = null;
    for (const node of $$('[data-panel]', panels)) {
      if (node.dataset.panel === name) continue;
      const r = node.getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      if (!best || d < best.d) best = { node, d, before: x < r.left + r.width / 2 };
    }
    return best;
  };
  let drag = null;
  const clearMarks = () => $$('.drop-before, .drop-after', panels).forEach((n) => n.classList.remove('drop-before', 'drop-after'));
  panels.addEventListener('pointerdown', (e) => {
    const grip = e.target.closest('[data-grip]');
    if (!grip || e.button !== 0) return;
    e.preventDefault();
    const node = grip.closest('[data-panel]');
    drag = { name: grip.dataset.grip, node, x: e.clientX, y: e.clientY, target: null };
    node.classList.add('dragging');
    grip.setPointerCapture(e.pointerId);
  });
  panels.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.node.style.transform = `translate(${e.clientX - drag.x}px, ${e.clientY - drag.y}px)`;
    clearMarks();
    drag.target = dropTarget(drag.name, e.clientX, e.clientY);
    drag.target?.node.classList.add(drag.target.before ? 'drop-before' : 'drop-after');
  });
  const endDrag = (commit) => {
    if (!drag) return;
    const { name, node, target } = drag;
    drag = null;
    clearMarks();
    node.classList.remove('dragging');
    node.style.transform = '';
    if (!commit || !target) return;
    const next = without(name);
    const at = next.indexOf(target.node.dataset.panel) + (target.before ? 0 : 1);
    next.splice(at, 0, name);
    move(name, next);
  };
  panels.addEventListener('pointerup', (e) => endDrag(Math.hypot(e.clientX - (drag?.x ?? e.clientX), e.clientY - (drag?.y ?? e.clientY)) > 6));
  panels.addEventListener('pointercancel', () => endDrag(false));
  panels.addEventListener('keydown', (e) => {
    const grip = e.target.closest('[data-grip]');
    if (!grip || !e.altKey) return;
    const dir = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0;
    if (!dir) return;
    e.preventDefault();
    step(grip.dataset.grip, dir);
  });

  // ---- Graph | Code: the dashboard or its HCL, one at a time.
  const viewButtons = $$('[data-view-btn]', dash);
  const showView = (view) => {
    board.dataset.view = view;
    for (const b of viewButtons) b.setAttribute('aria-pressed', String(b.dataset.viewBtn === view));
    undoButton.hidden = view !== 'graph';
    if (view === 'code') renderEditor();
  };
  for (const b of viewButtons) b.addEventListener('click', () => showView(b.dataset.viewBtn));

  // The host variable: multi-select with All, as `multi = true, all = true`.
  const varButtons = $$('[data-host]', dash);
  const syncVars = () => {
    for (const b of varButtons) {
      const v = b.dataset.host;
      b.setAttribute('aria-pressed', String(v === 'All' ? chosen.size === HOSTS.length : chosen.has(v) && chosen.size < HOSTS.length));
    }
  };
  for (const b of varButtons) {
    b.addEventListener('click', () => {
      const v = b.dataset.host;
      if (v === 'All') HOSTS.forEach((h) => chosen.add(h));
      else if (chosen.size === HOSTS.length) {
        chosen.clear();
        chosen.add(v);
      } else if (chosen.has(v)) {
        if (chosen.size > 1) chosen.delete(v);
      } else chosen.add(v);
      syncVars();
      renderPanels();
      announce(`host = ${chosen.size === HOSTS.length ? 'All' : hosts().join(', ')}`);
    });
  }

  // Add panel: a small menu, as the app's.
  const addButton = $('[data-add-menu]', dash);
  const menu = $('[data-menu]', dash);
  const closeMenu = () => {
    menu.hidden = true;
    addButton.setAttribute('aria-expanded', 'false');
  };
  addButton.addEventListener('click', () => {
    const open = menu.hidden;
    menu.hidden = !open;
    addButton.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector('button:not([disabled])')?.focus();
  });
  menu.addEventListener('keydown', (e) => {
    const items = $$('button:not([disabled])', menu);
    const i = items.indexOf(document.activeElement);
    if (e.key === 'Escape') {
      closeMenu();
      addButton.focus();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && e.target !== addButton && !addButton.contains(e.target)) closeMenu();
  });
  for (const item of $$('[data-add]', dash)) {
    item.addEventListener('click', () => {
      closeMenu();
      addBlock(item.dataset.add);
      addButton.focus();
    });
  }
  $('[data-save]', dash)?.addEventListener('click', () => toast('dash', 'Dashboard saved', 'service-overview'));

  const toast = (pane, title, detail) => {
    const t = $(`[data-pane="${pane}"] [data-toast]`) ?? $('[data-toast]');
    t.querySelector('b').textContent = title;
    t.querySelector('span').textContent = detail;
    t.hidden = false;
    announce(detail ? `${title}. ${detail}` : title);
    clearTimeout(t._timer);
    t._timer = setTimeout(() => (t.hidden = true), 3200);
  };

  renderEditor();
  syncVars();
  renderPanels();
  showView('graph');

  /* ---- Start a task: Import JSON logs ----------------------------------- */

  const task = $('[data-pane="task"]');
  const RECORDS = [
    { timestamp: '2026-12-08T09:58:10.004Z', level: 'info', service: 'api', latency_ms: 12, message: 'GET /api/users 200' },
    { timestamp: '2026-12-08T09:58:11.004Z', level: 'error', service: 'api', latency_ms: 830, message: 'POST /api/orders 500: db timeout' },
    { timestamp: '2026-12-08T09:58:12.004Z', level: 'warn', service: 'worker', latency_ms: 95, message: 'queue depth 1200 above threshold' },
  ];
  const table = (cols, rows) =>
    el('table', { class: 'sample' },
      el('thead', {}, el('tr', {}, ...cols.map(([name, type]) => el('th', {}, name, ...(type ? [el('em', { text: type })] : []))))),
      el('tbody', {}, ...rows.map((r) => el('tr', {}, ...cols.map(([name, , from]) => el('td', { text: String(r[from ?? name]) }))))));
  const field = (label, value) => el('div', { class: 'field-row' }, el('span', { text: label }), el('span', { class: 'input', text: value }));
  const RAW = [['timestamp', 'string'], ['level', 'string'], ['service', 'string'], ['latency_ms', 'int'], ['message', 'string']];
  const MAPPED = [['ts', 'string', 'timestamp'], ['level', 'tag', 'level'], ['service', 'tag', 'service'], ['latency_ms', 'int'], ['message', 'string']];
  const PARSED = [['ts', 'TIMESTAMP', 'timestamp'], ['level', 'TAG'], ['service', 'TAG'], ['latency_ms', 'FIELD'], ['message', 'FIELD']];
  let order = ['source', 'mapping', 'timestamp', 'target'];
  const STEPS = {
    source: {
      title: 'File or pasted records',
      summary: '3 records · NDJSON',
      settings: () => [field('Format', 'NDJSON'), field('Records', '{"timestamp":"2026-12-08T09:58:10…')],
      input: null,
      output: () => table(RAW, RECORDS),
    },
    mapping: {
      title: 'Map fields',
      summary: '5 columns, 1 renamed',
      settings: () => [field('timestamp', 'ts'), field('level', 'level · tag'), field('service', 'service · tag'), field('latency_ms', 'latency_ms · int')],
      input: () => table(RAW, RECORDS),
      output: () => table(MAPPED, RECORDS),
    },
    timestamp: {
      title: 'Parse timestamp',
      summary: 'ts · RFC 3339',
      settings: () => [field('Field', 'ts'), field('Format', 'RFC 3339')],
      input: () => table(MAPPED, RECORDS),
      output: () => table(PARSED, RECORDS),
    },
    target: {
      title: 'Target table',
      summary: 'app_logs · pipeline import_app_logs',
      settings: () => [field('Table', 'app_logs'), field('Pipeline', 'import_app_logs')],
      input: () => table(PARSED, RECORDS),
      output: null,
    },
  };
  let current = 'mapping';
  const detail = $('[data-step-detail]', task);
  const row = $('[data-steps]', task);
  const renderSteps = () => {
    const nodes = [];
    order.forEach((id, i) => {
      if (i) nodes.push(el('span', { class: 'link', 'aria-hidden': 'true' }));
      const s = STEPS[id];
      const b = el('button', { type: 'button', class: 'step', role: 'tab', 'aria-selected': String(id === current), tabindex: id === current ? '0' : '-1', 'data-step': id }, el('b', { text: s.title }), el('span', { text: s.summary }));
      b.addEventListener('click', () => {
        current = id;
        renderSteps();
        $(`[data-step="${id}"]`, task)?.focus();
      });
      b.addEventListener('keydown', (e) => {
        const at = order.indexOf(id);
        if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowLeft')) {
          e.preventDefault();
          tryMoveUp(id);
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          const next = order[(at + (e.key === 'ArrowRight' ? 1 : -1) + order.length) % order.length];
          current = next;
          renderSteps();
          $(`[data-step="${next}"]`, task)?.focus();
        }
      });
      nodes.push(b);
    });
    row.replaceChildren(...nodes);
    const s = STEPS[current];
    const io = el('div', {});
    if (s.input) io.append(el('h6', { text: 'Sample input' }), s.input());
    if (s.output) io.append(el('h6', { text: 'Sample output', style: s.input ? 'margin-top:10px' : '' }), s.output());
    if (!s.output) io.append(el('h6', { text: 'Writes to', style: 'margin-top:10px' }), el('div', { class: 'sub', text: 'public.app_logs, through pipeline import_app_logs' }));
    const moveUp = el('button', { type: 'button', class: 'btn ghost', 'data-move-up': '' }, 'Move up');
    moveUp.disabled = order.indexOf(current) <= 1 || current === 'target';
    moveUp.addEventListener('click', () => tryMoveUp(current));
    detail.replaceChildren(
      el('div', {}, el('h6', { text: s.title }), ...s.settings(), el('div', { style: 'margin-top:8px' }, moveUp)),
      io,
    );
  };
  const notice = $('[data-task-note]', task);
  const tryMoveUp = (id) => {
    const at = order.indexOf(id);
    if (at <= 0) return;
    if (id === 'source' || id === 'target' || order[at - 1] === 'source') {
      notice.textContent = `${STEPS[id === 'target' ? 'target' : 'source'].title} stays ${id === 'target' ? 'last' : 'first'}.`;
    } else if (id === 'timestamp' && order[at - 1] === 'mapping') {
      // Parse timestamp reads `ts`, which only Map fields provides.
      notice.textContent = "Can't move Parse timestamp there: Parse timestamp needs the field ts, which no step before it provides. The steps are as they were.";
    } else {
      order = [...order.slice(0, at - 1), id, order[at - 1], ...order.slice(at + 1)];
      notice.textContent = '';
    }
    announce(notice.textContent || `Moved ${STEPS[id].title}.`);
    renderSteps();
  };
  const result = $('[data-result]', task);
  $('[data-preview]', task).addEventListener('click', () => {
    result.hidden = false;
    result.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
    notice.textContent = 'Dry run of pipeline import_app_logs: nothing was written.';
    announce(notice.textContent);
  });
  $('[data-write]', task).addEventListener('click', () => toast('task', 'Records written', '3 rows to app_logs'));
  renderSteps();

  /* ---- MCP: an agent's session, played line by line ---------------------- */

  const mcp = (() => {
    const pane = $('[data-pane="mcp"]');
    const lines = $$('.term-line', pane);
    const replay = $('[data-replay]', pane);
    let timer = 0;
    let started = false;
    const showAll = () => lines.forEach((l) => (l.hidden = false));
    const play = () => {
      clearTimeout(timer);
      lines.forEach((l) => {
        l.hidden = true;
        l.classList.remove('show');
      });
      let i = 0;
      const next = () => {
        if (i >= lines.length) return;
        const line = lines[i++];
        line.hidden = false;
        line.classList.add('show');
        line.scrollIntoView({ block: 'nearest' });
        const pause = line.classList.contains('you') ? 900 : line.classList.contains('call') ? 650 : 380;
        timer = setTimeout(next, pause);
      };
      next();
    };
    replay.addEventListener('click', () => (reduced ? showAll() : play()));
    return {
      start() {
        if (started) return;
        started = true;
        if (!reduced) play();
      },
    };
  })();

  select(tabs.find((t) => t.getAttribute('aria-selected') === 'true')?.dataset.demoTab ?? 'dash');
})();
