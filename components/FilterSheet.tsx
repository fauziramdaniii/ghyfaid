"use client";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
/** Kartu filter: menetap di samping pada layar lebar, laci dari bawah pada HP. */
export function FilterSheet({ active, children }: { active: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    addEventListener("keydown", esc);
    return () => { document.body.style.overflow = ""; removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <>
      <button type="button" className="btn ghost small filter-open" aria-expanded={open} onClick={() => setOpen(true)}><Icon name="sliders" />Filter{active > 0 && ` (${active})`}</button>
      {open && <div className="shade" onClick={() => setOpen(false)} />}
      <aside className={`filter${open ? " open" : ""}`} aria-label="Filter">
        <div className="bar"><b className="filter-h">Filter</b><Icon name="sliders" /><button type="button" className="icon-btn filter-x" aria-label="Tutup filter" onClick={() => setOpen(false)}><Icon name="close" /></button></div>
        {children}
      </aside>
    </>
  );
}
