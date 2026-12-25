// The printed illustrations use the same algorithms as the interactive workbench.
// Run node tests/ph-figures.cjs --write to update the plots in the HTML guide.
const fs = require("node:fs");
const path = require("node:path");
const m = require("../src/assets/js/ph-analysis.js");
const orange = "#ae460e", teal = "#007669";

function figure({ title, x0, x1, y0, y1, xTicks, yTicks, lines, marker }) {
  const X = x => (45 + 640 * (x-x0) / (x1-x0)).toFixed(2);
  const Y = y => (166 - 127 * (y-y0) / (y1-y0)).toFixed(2);
  const body = [
    `<svg viewBox="0 0 720 196" role="img" aria-label="${title}" style="display:block;width:100%;font:12px Segoe UI, sans-serif">`,
    '<rect width="720" height="196" rx="8" fill="#f3f7fc"/>'
  ];
  for (const t of xTicks) {
    body.push(`<path d="M${X(t)} 39V166" stroke="#d8e3ef"/><text x="${X(t)}" y="184" text-anchor="middle">${t}</text>`);
  }
  for (const v of yTicks) {
    body.push(`<path d="M45 ${Y(v)}H685" stroke="#cedce9"/><text x="39" y="${Number(Y(v))+4}" text-anchor="end">${v}</text>`);
  }
  body.push(`<text x="45" y="21" fill="#0f2942" font-weight="700">${title}</text>`);
  lines.forEach(({ pairs, color, label, dash }, i) => {
    const pts = pairs.map(([x,y])=>X(x)+","+Y(y)).join(" ");
    const x = 356 + i * 168;
    body.push(`<text x="${x}" y="21" fill="${color}" font-weight="700">${label}</text>`,
      `<polyline stroke="${color}" fill="none" stroke-width="2.5" stroke-dasharray="${dash || "none"}" points="${pts}"/>`);
  });
  if (marker !== undefined) {
    body.push(`<path d="M${X(marker)} 39V166" stroke="#61758a" stroke-dasharray="3 3"/>`);
    for (const line of lines) {
      const point = line.pairs.find(p => p[0] === marker);
      body.push(`<circle cx="${X(marker)}" cy="${Y(point[1])}" r="4.5" fill="${line.color}"/>`);
    }
  }
  body.push("</svg>");
  return body.join("\n");
}

function figures() {
  const chem = total => Array.from({ length: 161 }, (_,i) => {
    const q = (i - 80) / 40;
    return [q,m.pulse(8,total,8,q).final];
  });
  const fit = model => Array.from({length:121},(_,t)=>[t,m.response(model,t)]);
  const robust = lambda => m.simulate(m.coefficients(m.models.vessel, {
    multiplier:1.6, extra:8, lambda
  })).samples.map(row => [row.t,row.ph]);
  return {
    CHEM: figure({
      title:"pH vs. Δq (µeq/L) · initial pH 8", x0:-2, x1:2, y0:5.8, y1:8.65,
      xTicks:[-2,-1,0,1,2], yTicks:[6,7,8,8.5], marker:-1,
      lines:[{pairs:chem(0),color:orange,label:"Water",dash:"6 3"},
        {pairs:chem(40),color:teal,label:"C = 40 µmol/L"}]
    }),
    FIT: figure({
      title:"pH vs. elapsed time (s) · +5 points", x0:0, x1:120, y0:7.96, y1:8.9,
      xTicks:[0,6,26,42,66,90,120], yTicks:[8,8.2,8.4,8.6,8.8], marker:42,
      lines:[{pairs:fit(m.models.vessel),color:teal,label:"A · Vessel"},
        {pairs:fit(m.models.batch),color:orange,label:"B · Batch",dash:"6 3"}]
    }),
    ROBUST: figure({
      title:"Changed vessel · pH vs. time (s)", x0:0, x1:240, y0:7.98, y1:8.38,
      xTicks:[0,10,40,80,110,150,180,210,240], yTicks:[8,8.1,8.2,8.3], marker:110,
      lines:[{pairs:robust(12),color:orange,label:"Reference · λ = 12 s",dash:"6 3"},
        {pairs:robust(24),color:teal,label:"Candidate · λ = 24 s"}]
    })
  };
}

function update(html) {
  for (const [id, plot] of Object.entries(figures())) {
    const start = "<!-- FIG_" + id + " -->";
    const end = "<!-- END_FIG_" + id + " -->";
    if (html.split(start).length !== 2) throw Error("Expected one " + start);
    const block = start + "\n" + plot + "\n" + end;
    html = html.replace(html.includes(end) ? new RegExp(start + "[\\s\\S]*?" + end) : start, () => block);
  }
  return html;
}
module.exports = { update };
if (require.main === module && process.argv.includes("--write")) {
  const book = path.resolve(__dirname,"../DeltaV_Study_Guide.html");
  fs.writeFileSync(book, update(fs.readFileSync(book,"utf8")));
}
