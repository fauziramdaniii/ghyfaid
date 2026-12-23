"use client";
import { useId, useState } from "react";
/** Semua isi tab tetap ada di halaman supaya terbaca mesin pencari. */
export function Tabs({ tabs }: { tabs: { label: string; body: React.ReactNode }[] }) {
  const [at, setAt] = useState(0), id = useId();
  const move = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = (at + step + tabs.length) % tabs.length;
    setAt(next);
    document.getElementById(`${id}t${next}`)?.focus();
  };
  return (
    <div>
      <div className="ptabs" role="tablist" onKeyDown={move}>{tabs.map((t, i) => (
        <button key={t.label} id={`${id}t${i}`} role="tab" aria-selected={i === at} aria-controls={`${id}p${i}`} tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}>{t.label}</button>))}</div>
      {tabs.map((t, i) => <div key={t.label} id={`${id}p${i}`} className="ptab" role="tabpanel" aria-labelledby={`${id}t${i}`} hidden={i !== at}>{t.body}</div>)}
    </div>
  );
}
