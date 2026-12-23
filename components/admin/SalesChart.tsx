"use client";
import { useEffect, useRef, useState } from "react";
import { rupiah } from "@/lib/format";
import type { Day } from "@/lib/report";

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("id-ID", { ...o, timeZone: "UTC" });
const short = fmt({ day: "numeric", month: "short" }), full = fmt({ dateStyle: "medium" });
const compact = (n: number) => (n >= 1e6 ? `${(n / 1e6).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt` : n >= 1e3 ? `${(n / 1e3).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb` : String(n));
/** Batas atas sumbu yang bulat, dibagi empat langkah. */
function top(max: number) {
  const raw = Math.max(max, 1000) / 4, p = 10 ** Math.floor(Math.log10(raw));
  return 4 * p * ([1, 2, 2.5, 5].find((m) => m * p >= raw) ?? 10);
}

/** Rentang lebih dari 62 hari digabung per minggu supaya batangnya tetap terbaca di HP. */
export function SalesChart({ days }: { days: Day[] }) {
  const [at, setAt] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(720);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    o.observe(box.current!);
    return () => o.disconnect();
  }, []);
  const weekly = days.length > 62, step = weekly ? 7 : 1;
  const bars = Array.from({ length: Math.ceil(days.length / step) }, (_, i) => {
    const g = days.slice(i * step, (i + 1) * step);
    return { from: g[0].day, to: g.at(-1)!.day, net: g.reduce((n, d) => n + d.net, 0), orders: g.reduce((n, d) => n + d.orders, 0) };
  });
  const H = 240, L = 52, B = 26, T = 10, max = top(Math.max(...bars.map((b) => b.net)));
  const slot = (W - L) / bars.length, bw = Math.max(1, Math.min(28, slot - 2)), y = (v: number) => T + (H - T - B) * (1 - v / max);
  const every = Math.max(1, Math.ceil(bars.length / Math.max(2, Math.floor((W - L) / 70))));
  const name = (b: (typeof bars)[number]) => (b.from === b.to ? full.format(new Date(b.from)) : `${short.format(new Date(b.from))} sampai ${full.format(new Date(b.to))}`);
  const shown = at === null ? null : bars[at];
  return (
    <div>
      {weekly && <p className="hint">Digabung per 7 hari.</p>}
      <div className="chart" ref={box} onMouseLeave={() => setAt(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Grafik batang penjualan bersih">
          {[0, 1, 2, 3, 4].map((i) => <g key={i} aria-hidden><line x1={L} x2={W} y1={y((max * i) / 4)} y2={y((max * i) / 4)} stroke="#e6e6e6" /><text x={L - 8} y={y((max * i) / 4) + 4} textAnchor="end">{compact((max * i) / 4)}</text></g>)}
          {bars.map((b, i) => {
            const cx = L + slot * (i + 0.5), h = y(0) - y(b.net), r = Math.min(4, bw / 2, h);
            return (
              <g key={b.from} role="img" tabIndex={0} aria-label={`${name(b)}: ${rupiah(b.net)}, ${b.orders} pesanan`} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onClick={() => setAt(i)}>
                <rect x={cx - slot / 2} y={T} width={slot} height={H - T - B} fill="transparent" />
                {h > 0 && <path className="bar-m" d={`M${cx - bw / 2} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} />}
                {i % every === 0 && <text x={cx} y={H - 6} textAnchor="middle" aria-hidden>{short.format(new Date(b.from))}</text>}
              </g>);
          })}
        </svg>
        {shown && at !== null && <div className="tip" style={{ left: Math.min(W - 95, Math.max(95, L + slot * (at + 0.5))) }}><b>{rupiah(shown.net)}</b><br />{name(shown)}, {shown.orders} pesanan</div>}
      </div>
      <details><summary>Lihat sebagai tabel</summary><div className="tbl"><table><thead><tr><th>Tanggal</th><th className="n">Pesanan</th><th className="n">Penjualan bersih</th></tr></thead>
        <tbody>{bars.map((b) => <tr key={b.from}><td>{name(b)}</td><td className="n">{b.orders}</td><td className="n">{rupiah(b.net)}</td></tr>)}</tbody></table></div></details>
    </div>
  );
}
