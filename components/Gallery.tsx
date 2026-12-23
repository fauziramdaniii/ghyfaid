"use client";
import { useState } from "react";
import { Art } from "./Art";

/** Foto besar yang berganti halus: foto lama tetap di bawah sampai foto baru selesai dimuat. */
export function Photo({ src, color, kind, alt }: { src: string | null; color: string; kind: string; alt: string }) {
  const [shown, setShown] = useState(src);
  if (!src) return <Art color={color} kind={kind} alt={alt} eager />;
  return (
    <div className="photo">
      {shown && <Art src={shown} color={color} kind={kind} alt={shown === src ? alt : ""} eager />}
      {shown !== src && <img key={src} className="art next" src={src} alt={alt} width={800} height={800} onAnimationEnd={() => setShown(src)}
        ref={(el) => { if (el?.complete) el.dataset.in = ""; }} onLoad={(e) => { e.currentTarget.dataset.in = ""; }} />}
    </div>
  );
}
