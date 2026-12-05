/**
 * Accessible 7-axis SVG Radar Chart + semantic table fallback.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

export function renderRadarFigure(axes) {
  const figure = document.createElement("figure");
  figure.className = "radar-figure";

  const size = 290;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 92;
  const count = axes.length;

  const svg = svgEl("svg", {
    role: "img",
    viewBox: `0 0 ${size} ${size}`,
    width: "260",
    height: "260",
    "aria-label": "7대 AI 판별 능력치 레이더 차트"
  });

  // Concentric reference rings (25%, 50%, 75%, 100%)
  for (const level of [0.25, 0.5, 0.75, 1]) {
    const pts = axes
      .map((_, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
        const r = radius * level;
        return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
      })
      .join(" ");
    svg.appendChild(
      svgEl("polygon", {
        points: pts,
        fill: "none",
        stroke: "currentColor",
        "stroke-opacity": level === 1 ? "0.38" : "0.16",
        "stroke-width": level === 1 ? "1.5" : "1"
      })
    );
  }

  // Axis spokes and vertex labels
  axes.forEach((axis, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
    const x2 = cx + radius * Math.cos(angle);
    const y2 = cy + radius * Math.sin(angle);
    svg.appendChild(
      svgEl("line", {
        x1: cx,
        y1: cy,
        x2: x2.toFixed(1),
        y2: y2.toFixed(1),
        stroke: "currentColor",
        "stroke-opacity": "0.22",
        "stroke-width": "1"
      })
    );

    const lx = cx + (radius + 26) * Math.cos(angle);
    const ly = cy + (radius + 26) * Math.sin(angle);
    const text = svgEl("text", {
      x: lx.toFixed(1),
      y: ly.toFixed(1),
      "text-anchor": "middle",
      "dominant-baseline": "central",
      fill: "currentColor",
      "font-size": "10.5",
      "font-weight": "700"
    });
    text.textContent = axis.shortLabel;
    svg.appendChild(text);
  });

  // Player stat polygon (minimum 12% visual dot if attempted 0 so center stays legible)
  const statPts = axes
    .map((axis, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count;
      const ratio = axis.attempts > 0 ? Math.max(0.12, axis.accuracyPct / 100) : 0.1;
      const r = radius * ratio;
      return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
    })
    .join(" ");

  svg.appendChild(
    svgEl("polygon", {
      points: statPts,
      fill: "var(--color-real)",
      "fill-opacity": "0.28",
      stroke: "var(--color-real)",
      "stroke-width": "2.4"
    })
  );

  figure.appendChild(svg);

  const caption = document.createElement("figcaption");
  caption.textContent = "최근 플레이 기록 기반 7대 AI 조작 판별 정확도";
  figure.appendChild(caption);

  // Semantic data table alternative inside <details>
  const details = document.createElement("details");
  details.style.width = "100%";
  const summary = document.createElement("summary");
  summary.textContent = "7개 능력치 상세 표로 보기";
  summary.style.fontSize = "0.82rem";
  summary.style.fontWeight = "700";
  summary.style.cursor = "pointer";
  details.appendChild(summary);

  const table = document.createElement("table");
  table.className = "radar-table";
  const tCaption = document.createElement("caption");
  tCaption.className = "visually-hidden";
  tCaption.textContent = "AI 조작 유형별 판별 정확도";
  table.appendChild(tCaption);

  const thead = document.createElement("thead");
  const headRow = document.createElement("tr");
  for (const col of ["능력 축", "유형", "정답/시도", "정확도"]) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = col;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  for (const axis of axes) {
    const tr = document.createElement("tr");
    const c1 = document.createElement("td");
    c1.textContent = axis.label;
    const c2 = document.createElement("td");
    c2.textContent = axis.shortLabel;
    const c3 = document.createElement("td");
    c3.textContent = `${axis.correct}/${axis.attempts}`;
    const c4 = document.createElement("td");
    c4.textContent = axis.attempts > 0 ? `${axis.accuracyPct}%` : "미측정";
    tr.append(c1, c2, c3, c4);
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  details.appendChild(table);
  figure.appendChild(details);

  return figure;
}
