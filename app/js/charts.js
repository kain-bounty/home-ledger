// Hand-drawn SVG charts. Each function returns an <svg> string sized by its
// viewBox, so it scales to the card it sits in. No chart library is used.

import { esc, moneyShort } from './format.js';

const f1 = (n) => Math.round(n * 10) / 10;

function niceMax(v) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const step = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((x) => n <= x);
  return step * p;
}

function svg(w, h, body, label) {
  return '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label) + '" preserveAspectRatio="xMidYMid meet">' + body + '</svg>';
}

function yAxis(x0, x1, y0, y1, max, fmt, ticks = 4) {
  let s = '';
  for (let i = 0; i <= ticks; i++) {
    const v = (max * i) / ticks;
    const y = f1(y1 - ((y1 - y0) * i) / ticks);
    s += '<line class="grid" x1="' + x0 + '" x2="' + x1 + '" y1="' + y + '" y2="' + y + '"/>';
    s += '<text class="ax" x="' + (x0 - 6) + '" y="' + (y + 4) + '" text-anchor="end">' + esc(fmt(v)) + '</text>';
  }
  return s;
}

/** Ring split into parts: [{ value, color, label }]. */
export function donut(parts, { size = 180, thick = 26, top = '', bottom = '' } = {}) {
  const total = parts.reduce((s, p) => s + Math.max(0, p.value), 0) || 1;
  const r = size / 2 - thick / 2 - 2;
  const c = 2 * Math.PI * r;
  let off = 0;
  let arcs = '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" class="track" stroke-width="' + thick + '"/>';
  for (const p of parts) {
    const len = (Math.max(0, p.value) / total) * c;
    arcs += '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + p.color + '" stroke-width="' + thick + '" stroke-dasharray="' + f1(Math.max(0, len - 1.5)) + ' ' + f1(c) + '" stroke-dashoffset="' + f1(-off) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"><title>' + esc(p.label) + '</title></circle>';
    off += len;
  }
  arcs += '<text class="d-top" x="' + size / 2 + '" y="' + (size / 2 + 2) + '" text-anchor="middle">' + esc(top) + '</text>';
  arcs += '<text class="d-bot" x="' + size / 2 + '" y="' + (size / 2 + 20) + '" text-anchor="middle">' + esc(bottom) + '</text>';
  return svg(size, size, arcs, 'Donut chart: ' + parts.map((p) => p.label).join(', '));
}

/** Progress ring for one goal. */
export function ring(share, color, size = 84, label = '') {
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  const s = Math.max(0, Math.min(1, share));
  const body =
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" class="track" fill="none" stroke-width="10"/>' +
    '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + f1(c * s) + ' ' + f1(c) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>' +
    '<text class="r-txt" x="' + size / 2 + '" y="' + (size / 2 + 6) + '" text-anchor="middle">' + Math.round(s * 100) + '%</text>';
  return svg(size, size, body, label || Math.round(s * 100) + '% complete');
}

/** Side-by-side bars per label: series [{ name, color, values }]. */
export function groupedBars(labels, series, { w = 640, h = 240, fmt = moneyShort, highlight = -1 } = {}) {
  const L = 52, R = 8, T = 12, B = 26;
  const max = niceMax(Math.max(...series.flatMap((s) => s.values)));
  const slot = (w - L - R) / labels.length;
  const bw = Math.min(16, (slot * 0.72) / series.length);
  let s = yAxis(L, w - R, T, h - B, max, fmt);
  labels.forEach((lab, i) => {
    const x0 = L + slot * i + (slot - bw * series.length) / 2;
    if (i === highlight) s += '<rect class="hl" x="' + f1(L + slot * i + 1) + '" y="' + T + '" width="' + f1(slot - 2) + '" height="' + (h - B - T) + '" rx="4"/>';
    series.forEach((se, k) => {
      const v = se.values[i];
      const bh = ((h - B - T) * v) / max;
      s += '<rect x="' + f1(x0 + k * bw) + '" y="' + f1(h - B - bh) + '" width="' + f1(bw - 2) + '" height="' + f1(bh) + '" rx="2" fill="' + se.color + '"><title>' + esc(lab + ' · ' + se.name + ': ' + fmt(v)) + '</title></rect>';
    });
    s += '<text class="ax" x="' + f1(L + slot * i + slot / 2) + '" y="' + (h - 8) + '" text-anchor="middle">' + esc(lab) + '</text>';
  });
  return svg(w, h, s, 'Bar chart of ' + series.map((x) => x.name).join(' and '));
}

/** Stacked bars per label: series [{ name, color, values }]. */
export function stackedBars(labels, series, { w = 640, h = 240, fmt = moneyShort, line = null } = {}) {
  const L = 52, R = 8, T = 12, B = 26;
  const totals = labels.map((_, i) => series.reduce((s, se) => s + Math.max(0, se.values[i]), 0));
  const max = niceMax(Math.max(...totals, line ? line.value : 0));
  const slot = (w - L - R) / labels.length;
  const bw = Math.min(30, slot * 0.62);
  let s = yAxis(L, w - R, T, h - B, max, fmt);
  labels.forEach((lab, i) => {
    let y = h - B;
    const x = L + slot * i + (slot - bw) / 2;
    series.forEach((se) => {
      const bh = ((h - B - T) * Math.max(0, se.values[i])) / max;
      y -= bh;
      s += '<rect x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(bw) + '" height="' + f1(Math.max(0, bh - 1)) + '" fill="' + se.color + '"><title>' + esc(lab + ' · ' + se.name + ': ' + fmt(se.values[i])) + '</title></rect>';
    });
    s += '<text class="ax" x="' + f1(x + bw / 2) + '" y="' + (h - 8) + '" text-anchor="middle">' + esc(lab) + '</text>';
  });
  if (line) {
    const y = f1(h - B - ((h - B - T) * line.value) / max);
    s += '<line class="ref" x1="' + L + '" x2="' + (w - R) + '" y1="' + y + '" y2="' + y + '"/><text class="ref-t" x="' + (w - R) + '" y="' + (y - 5) + '" text-anchor="end">' + esc(line.label) + '</text>';
  }
  return svg(w, h, s, 'Stacked bars of ' + series.map((x) => x.name).join(', '));
}

/** Lines over labels: series [{ name, color, values, area, dash }]. */
export function lineChart(labels, series, { w = 640, h = 220, fmt = moneyShort, min = null, max = null, ref = null, every = 1, dots = true } = {}) {
  const L = 52, R = 12, T = 14, B = 26;
  const all = series.flatMap((s) => s.values.filter((v) => v != null));
  let lo = min != null ? min : Math.min(0, ...all);
  let hi = max != null ? max : niceMax(Math.max(...all, ref ? ref.value : 0));
  if (min == null && lo > 0) lo = 0;
  const X = (i) => L + ((w - L - R) * i) / Math.max(1, labels.length - 1);
  const Y = (v) => T + (h - T - B) * (1 - (v - lo) / (hi - lo || 1));
  let s = '';
  for (let i = 0; i <= 4; i++) {
    const v = lo + ((hi - lo) * i) / 4;
    s += '<line class="grid" x1="' + L + '" x2="' + (w - R) + '" y1="' + f1(Y(v)) + '" y2="' + f1(Y(v)) + '"/><text class="ax" x="' + (L - 6) + '" y="' + f1(Y(v) + 4) + '" text-anchor="end">' + esc(fmt(v)) + '</text>';
  }
  labels.forEach((lab, i) => {
    if (i % every === 0 || i === labels.length - 1) s += '<text class="ax" x="' + f1(X(i)) + '" y="' + (h - 8) + '" text-anchor="middle">' + esc(lab) + '</text>';
  });
  if (ref) s += '<line class="ref" x1="' + L + '" x2="' + (w - R) + '" y1="' + f1(Y(ref.value)) + '" y2="' + f1(Y(ref.value)) + '"/><text class="ref-t" x="' + (w - R) + '" y="' + f1(Y(ref.value) - 5) + '" text-anchor="end">' + esc(ref.label) + '</text>';
  for (const se of series) {
    const pts = se.values.map((v, i) => (v == null ? null : [f1(X(i)), f1(Y(v))])).filter(Boolean);
    if (!pts.length) continue;
    const d = 'M' + pts.map((p) => p.join(',')).join('L');
    if (se.area) s += '<path d="' + d + 'L' + pts[pts.length - 1][0] + ',' + f1(Y(lo)) + 'L' + pts[0][0] + ',' + f1(Y(lo)) + 'Z" fill="' + se.color + '" opacity=".14"/>';
    s += '<path d="' + d + '" fill="none" stroke="' + se.color + '" stroke-width="2.5" stroke-linejoin="round"' + (se.dash ? ' stroke-dasharray="6 5"' : '') + '/>';
    if (dots && !se.dash) for (let i = 0; i < pts.length; i++) s += '<circle cx="' + pts[i][0] + '" cy="' + pts[i][1] + '" r="3.2" fill="#fff" stroke="' + se.color + '" stroke-width="2"><title>' + esc(se.name + ': ' + fmt(se.values[i])) + '</title></circle>';
  }
  return svg(w, h, s, 'Line chart of ' + series.map((x) => x.name).join(' and '));
}

/** Horizontal bars, optionally with a budget marker: rows [{ label, value, color, mark, sub }]. */
export function hbars(rows, { w = 520, row = 30, fmt = moneyShort, labelW = 168 } = {}) {
  const max = niceMax(Math.max(...rows.map((r) => Math.max(r.value, r.mark || 0))));
  const x0 = labelW, x1 = w - 64;
  let s = '';
  rows.forEach((r, i) => {
    const y = i * row + 6;
    const bw = ((x1 - x0) * r.value) / max;
    s += '<text class="lab" x="' + (x0 - 8) + '" y="' + (y + 13) + '" text-anchor="end">' + esc(r.label) + '</text>';
    s += '<rect class="track-r" x="' + x0 + '" y="' + y + '" width="' + (x1 - x0) + '" height="16" rx="4"/>';
    s += '<rect x="' + x0 + '" y="' + y + '" width="' + f1(Math.max(2, bw)) + '" height="16" rx="4" fill="' + (r.color || '#1f4e5f') + '"><title>' + esc(r.label + ': ' + fmt(r.value)) + '</title></rect>';
    if (r.mark) {
      const mx = f1(x0 + ((x1 - x0) * r.mark) / max);
      s += '<line class="mark" x1="' + mx + '" x2="' + mx + '" y1="' + (y - 3) + '" y2="' + (y + 19) + '"/>';
    }
    s += '<text class="val" x="' + (x1 + 6) + '" y="' + (y + 13) + '">' + esc(fmt(r.value)) + '</text>';
  });
  return svg(w, rows.length * row + 4, s, 'Bar list: ' + rows.map((r) => r.label).join(', '));
}

/** Category × month grid shaded by spend relative to budget. */
export function heatmap(rowLabels, colLabels, matrix, { w = 640, cell = 22, labelW = 150, fmt = moneyShort, budgets = [] } = {}) {
  const cw = (w - labelW - 4) / colLabels.length;
  let s = '';
  colLabels.forEach((c, j) => (s += '<text class="ax" x="' + f1(labelW + cw * j + cw / 2) + '" y="12" text-anchor="middle">' + esc(c) + '</text>'));
  rowLabels.forEach((r, i) => {
    const y = 20 + i * cell;
    s += '<text class="lab" x="' + (labelW - 8) + '" y="' + (y + cell / 2 + 4) + '" text-anchor="end">' + esc(r) + '</text>';
    matrix[i].forEach((v, j) => {
      const b = budgets[i] || 1;
      const ratio = v / b;
      const cls = v === 0 ? 'h0' : ratio < 0.6 ? 'h1' : ratio < 0.9 ? 'h2' : ratio <= 1.05 ? 'h3' : ratio <= 1.5 ? 'h4' : 'h5';
      s += '<rect class="' + cls + '" x="' + f1(labelW + cw * j + 1) + '" y="' + (y + 1) + '" width="' + f1(cw - 2) + '" height="' + (cell - 2) + '" rx="3"><title>' + esc(r + ', ' + colLabels[j] + ': ' + fmt(v)) + '</title></rect>';
    });
  });
  return svg(w, 20 + rowLabels.length * cell + 2, s, 'Heatmap of spending by category and month');
}

/** Month calendar shaded by daily spend. values[i] is day i+1. */
export function calendarHeat(firstWeekday, values, { w = 320, today = 0, fmt = moneyShort } = {}) {
  const cw = w / 7;
  const ch = 34;
  const max = Math.max(...values, 1);
  let s = '';
  ['S', 'M', 'T', 'W', 'T', 'F', 'S'].forEach((d, i) => (s += '<text class="ax" x="' + f1(cw * i + cw / 2) + '" y="12" text-anchor="middle">' + d + '</text>'));
  values.forEach((v, i) => {
    const pos = firstWeekday + i;
    const x = (pos % 7) * cw;
    const y = 18 + Math.floor(pos / 7) * ch;
    const a = v ? 0.15 + 0.85 * Math.sqrt(v / max) : 0;
    const future = today && i + 1 > today;
    s += '<rect x="' + f1(x + 2) + '" y="' + (y + 2) + '" width="' + f1(cw - 4) + '" height="' + (ch - 4) + '" rx="5" class="' + (future ? 'cal-f' : 'cal') + '"' + (v && !future ? ' style="fill-opacity:' + a.toFixed(2) + '"' : '') + '><title>' + esc('Day ' + (i + 1) + ': ' + fmt(v)) + '</title></rect>';
    s += '<text class="cal-n' + (a > 0.55 ? ' inv' : '') + (i + 1 === today ? ' today' : '') + '" x="' + f1(x + 7) + '" y="' + (y + 15) + '">' + (i + 1) + '</text>';
  });
  const rows = Math.ceil((firstWeekday + values.length) / 7);
  return svg(w, 18 + rows * ch, s, 'Calendar of daily spending');
}

/** Cash-flow waterfall: income in, then each outflow, ending at what is left. */
export function waterfall(steps, { w = 640, h = 230, fmt = moneyShort } = {}) {
  const L = 52, R = 8, T = 16, B = 40;
  const start = steps[0].value;
  const max = niceMax(start);
  const slot = (w - L - R) / (steps.length + 1);
  const bw = slot * 0.6;
  const Y = (v) => T + (h - T - B) * (1 - v / max);
  let s = yAxis(L, w - R, T, h - B, max, fmt);
  let level = 0;
  const bars = [...steps, { label: 'Left over', value: null, color: '#2f7d5b' }];
  bars.forEach((st, i) => {
    const x = L + slot * i + (slot - bw) / 2;
    let top, bot, v;
    if (i === 0) { top = start; bot = 0; level = start; v = start; }
    else if (st.value === null) { top = level; bot = 0; v = level; }
    else { top = level; bot = level - st.value; level = bot; v = -st.value; }
    s += '<rect x="' + f1(x) + '" y="' + f1(Y(top)) + '" width="' + f1(bw) + '" height="' + f1(Math.max(1, Y(bot) - Y(top))) + '" rx="3" fill="' + st.color + '"><title>' + esc(st.label + ': ' + fmt(v)) + '</title></rect>';
    if (i < bars.length - 1) s += '<line class="conn" x1="' + f1(x + bw) + '" x2="' + f1(x + slot) + '" y1="' + f1(Y(level)) + '" y2="' + f1(Y(level)) + '"/>';
    s += '<text class="val" x="' + f1(x + bw / 2) + '" y="' + f1(Y(top) - 5) + '" text-anchor="middle">' + esc((v < 0 ? '−' : '') + fmt(Math.abs(v))) + '</text>';
    s += '<text class="ax" x="' + f1(x + bw / 2) + '" y="' + (h - 22) + '" text-anchor="middle">' + esc(st.label) + '</text>';
  });
  return svg(w, h, s, 'Cash flow waterfall');
}

/** Tiny trend line without axes. */
export function sparkline(values, color = '#1f4e5f', { w = 120, h = 32 } = {}) {
  const lo = Math.min(...values), hi = Math.max(...values);
  const X = (i) => f1(2 + ((w - 4) * i) / (values.length - 1));
  const Y = (v) => f1(h - 3 - ((h - 6) * (v - lo)) / (hi - lo || 1));
  const d = 'M' + values.map((v, i) => X(i) + ',' + Y(v)).join('L');
  return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2"/><circle cx="' + X(values.length - 1) + '" cy="' + Y(values[values.length - 1]) + '" r="3" fill="' + color + '"/></svg>';
}

export function legend(items) {
  return '<ul class="legend">' + items.map((i) => '<li><i style="background:' + i.color + '"></i>' + esc(i.label) + '</li>').join('') + '</ul>';
}
