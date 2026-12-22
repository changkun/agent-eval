// What isolation costs in start-up time and memory, from two published sources that
// measure different things, so each has its own panel and axis.
//
// Upper panel: virtual machine monitors, from the Firecracker paper (Agache et al.,
// NSDI 2020) and its public data (github.com/firecracker-microvm/nsdi2020-data,
// data/m5d.metal/boot-serial-*-cdf.dat, Apache-2.0). Boot time is "the time between
// when VMM process is forked and the guest kernel forks its init process", 1 vCPU and
// 256 MB, 500 boots one after another. Each row shows min to max (thin line), the
// 10th to 90th percentile (bar) and the median (dot); quantiles were read off the
// published CDFs. FC-pre is Firecracker configured before the clock starts, FC is end
// to end through its API, and the QEMU curve uses the qboot BIOS. The note is the
// paper's memory overhead per VM: about 3 MB (Firecracker), 13 MB (Cloud Hypervisor),
// 131 MB (QEMU).
//
// Lower panel: containers started through Docker, from the gVisor performance guide
// (gvisor.dev/performance/startup.csv and density.csv, undated): runc is the ordinary
// container runtime, runsc is gVisor. Start-up is the total time to start a container
// through Docker, and for node and ruby until a request to the bound port succeeds;
// the guide notes that most of it is Docker itself. The note is memory per container,
// host memory before and after 50 containers divided by 50. One value per row: the
// guide gives no spread.
//
// The slider multiplies each per-instance memory overhead by the number of trials
// running at once on one machine.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, svg, text, wrapText } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { readout, rows } from "bookkit/figures/lib/rows.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { rowGrid } from "./lib/charts.ts";

// Serial boots, ms: min, p10, median, p90, p99, max (Firecracker data, see header).
const VMM: Array<{ key: string; q: [number, number, number, number, number, number]; mem: number }> = [
  { key: "fcpre", q: [104, 109, 110, 113, 115, 121], mem: 3 },
  { key: "fc", q: [152.4, 156.7, 160.8, 167.8, 172.5, 177.1], mem: 3 },
  { key: "chv", q: [93.6, 100.1, 102.5, 105.0, 109.7, 113.1], mem: 13 },
  { key: "qemu", q: [198.0, 208.2, 213.9, 218.2, 220.7, 229.4], mem: 131 },
];
// Docker start-up, ms, and memory per container, MB (gVisor guide, see header).
const DOCKER: Array<{ app: string; rt: "runc" | "runsc"; ms: number; mb: number }> = [
  { app: "empty", rt: "runc", ms: 1193.1, mb: 4.09 },
  { app: "empty", rt: "runsc", ms: 1144.2, mb: 23.70 },
  { app: "node", rt: "runc", ms: 2558.0, mb: 76.71 },
  { app: "node", rt: "runsc", ms: 2441.9, mb: 124.08 },
  { app: "ruby", rt: "runc", ms: 2530.1, mb: 45.74 },
  { app: "ruby", rt: "runsc", ms: 2455.7, mb: 106.14 },
];

const words = {
  zh: {
    names: { fcpre: "Firecracker（预先配置）", fc: "Firecracker（端到端）", chv: "Cloud Hypervisor", qemu: "QEMU" } as Record<string, string>,
    app: { empty: "空容器", node: "node 应用", ruby: "ruby 应用" } as Record<string, string>,
    rt: { runc: "runc", runsc: "gVisor" } as Record<string, string>,
  },
  en: {
    names: { fcpre: "Firecracker (pre-configured)", fc: "Firecracker (end to end)", chv: "Cloud Hypervisor", qemu: "QEMU" } as Record<string, string>,
    app: { empty: "Empty", node: "node app", ruby: "ruby app" } as Record<string, string>,
    rt: { runc: "runc", runsc: "gVisor" } as Record<string, string>,
  },
};

const labels = {
  zh: {
    titleA: "虚拟机监视器的启动时间（Firecracker 论文的公开数据，串行启动 500 次）",
    titleB: "通过 Docker 启动容器（gVisor 文档的测量，每项一个值）",
    xA: "从进程创建到客户内核启动 init（毫秒）", xB: "通过 Docker 启动到可用（毫秒）",
    memA: "每台 +{v} MB", memB: "每个 {v} MB",
    read: "同时运行 {n} 次试验时，虚拟机监视器的额外内存共约：Firecracker {fc}，Cloud Hypervisor {chv}，QEMU {qemu}（每台按论文的 3、13、131\u00a0MB）。空容器换成 gVisor，每个多约 19.6\u00a0MB，共多约 {gv}。两块面板的测量方法不同，数值不能互相比较。",
    describe: "Firecracker 论文的数据：预先配置的 Firecracker 启动中位数 110 毫秒，端到端 161 毫秒，Cloud Hypervisor 103 毫秒，QEMU 214 毫秒。gVisor 文档：通过 Docker 启动空容器，runc 约 1193 毫秒，gVisor 约 1144 毫秒。同时运行 {n} 次试验时，QEMU 的额外内存共约 {qemu}，Firecracker 约 {fc}。",
  },
  en: {
    titleA: "Boot time of virtual machine monitors (public data of the Firecracker paper, 500 serial boots)",
    titleB: "Starting a container through Docker (gVisor guide, one value per row)",
    xA: "VMM process start to guest init (ms)", xB: "Docker start to ready (ms)",
    memA: "+{v} MB each", memB: "{v} MB each",
    read: "With {n} trials running at once, the VMMs' extra memory comes to about: Firecracker {fc}, Cloud Hypervisor {chv}, QEMU {qemu} (3, 13, and 131 MB each, as in the paper). An empty container under gVisor takes about 19.6 MB more than under runc, {gv} more in all. The two panels measure different things; their numbers do not compare.",
    describe: "Firecracker paper data: pre-configured Firecracker boots in a median of 110 ms, end to end 161 ms, Cloud Hypervisor 103 ms, QEMU 214 ms. gVisor guide: starting an empty container through Docker takes about 1193 ms with runc and 1144 ms with gVisor. With {n} trials at once, QEMU's extra memory is about {qemu} in all, Firecracker's about {fc}.",
  },
};

const params = {
  n: { kind: "range", label: { en: "Trials running at once", zh: "同时运行的试验数" }, min: 1, max: 200, default: 100, step: 1 },
} as const;

type P = { n: number };

function mem(mb: number): string {
  // Decimal units, as in the text (1 GB = 1000 MB); a no-break space keeps the unit with the number.
  return mb >= 1000 ? `${(mb / 1000).toFixed(1)}\u00a0GB` : `${Math.round(mb)}\u00a0MB`;
}

function vars(p: P) {
  return {
    n: p.n, fc: mem(3 * p.n), chv: mem(13 * p.n), qemu: mem(131 * p.n), gv: mem((23.70 - 4.09) * p.n),
  };
}

function title(s: string, W: number, y: number): { svg: string; end: number } {
  const lines = wrapText(s, W - 16, TYPE.body);
  return {
    svg: lines.map((ln, i) => text(8, y + i * 16, ln, { "font-size": TYPE.body, class: "fig-t-strong" })).join(""),
    end: y + (lines.length - 1) * 16,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], Wd = words[lang], W = st.w;
  const out: string[] = [];

  const tA = title(L.titleA, W, 14);
  out.push(tA.svg);
  const A = rows({ w: W, top: tA.end + 8, n: VMM.length, gutter: 176, noteGutter: 92 });
  const xA = linear([0, 250], [A.left, A.right]);
  // The gridlines go per row on a phone, clear of the names above the marks (rowGrid).
  out.push(...rowGrid(A, xA, { count: A.narrow ? 5 : 6 }));
  out.push(axis({ scale: xA, orient: "bottom", at: A.bottom, span: [A.top, A.bottom], grid: false, title: L.xA, count: A.narrow ? 5 : 6 }));
  VMM.forEach((v, i) => {
    const y = A.cy(i);
    const [mn, p10, med, p90, , mx] = v.q;
    out.push(A.label(i, Wd.names[v.key], { note: tpl(L.memA, { v: v.mem }) }));
    out.push(el("line", { x1: xA(mn), x2: xA(mx), y1: y, y2: y, stroke: R.env, "stroke-width": 1.2 }));
    out.push(el("rect", { x: xA(p10), y: y - 5, width: Math.max(2, xA(p90) - xA(p10)), height: 10, rx: 2, fill: R.env, opacity: 0.35 }));
    out.push(el("circle", { cx: xA(med), cy: y, r: 4.2, fill: R.env, stroke: C.paper, "stroke-width": 1.5 }));
  });

  const tB = title(L.titleB, W, A.bottom + 62);
  out.push(tB.svg);
  const B = rows({ w: W, top: tB.end + 8, n: DOCKER.length, gutter: 176, noteGutter: 92 });
  const xB = linear([0, 3000], [B.left, B.right]);
  out.push(...rowGrid(B, xB, { count: B.narrow ? 4 : 6 }));
  out.push(axis({ scale: xB, orient: "bottom", at: B.bottom, span: [B.top, B.bottom], grid: false, title: L.xB, count: B.narrow ? 4 : 6 }));
  DOCKER.forEach((d, i) => {
    const y = B.cy(i);
    if (i % 2 === 1 && i < DOCKER.length - 1) out.push(B.rule(i));
    out.push(B.label(i, `${Wd.app[d.app]} · ${Wd.rt[d.rt]}`, { note: tpl(L.memB, { v: d.mb >= 10 ? d.mb.toFixed(0) : d.mb.toFixed(1) }) }));
    out.push(el("line", { x1: xB(0), x2: xB(d.ms), y1: y, y2: y, stroke: C.rule, "stroke-width": 1 }));
    const fill = d.rt === "runc" ? C.paper : R.env;
    out.push(el("circle", { cx: xB(d.ms), cy: y, r: 4.2, fill, stroke: R.env, "stroke-width": 1.8 }));
  });

  const ro = readout(tpl(L.read, vars(st.p)), W, B.bottom + 62);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c07-startup",
  title: { en: "Start-up time and memory of isolation mechanisms", zh: "各种隔离方式的启动时间与内存开销" },
  labels,
  params,
  snapshots: {
    one: (p) => ({ ...p, n: 1 }),
    many: (p) => ({ ...p, n: 200 }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
