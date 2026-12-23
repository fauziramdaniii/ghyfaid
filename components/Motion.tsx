"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Bagian bertanda data-rise naik perlahan saat masuk layar, seperti di template Shopco.
 * Halaman dari server selalu terlihat penuh: yang disembunyikan hanya bagian yang masih di bawah layar,
 * jadi isi tetap terbaca oleh Google dan saat JavaScript mati.
 */
export function Motion() {
  const path = usePathname();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const io = new IntersectionObserver((list) => list.forEach((e) => {
      if (!e.isIntersecting) return;
      (e.target as HTMLElement).dataset.rise = "in";
      io.unobserve(e.target);
    }), { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll<HTMLElement>("[data-rise]").forEach((el) => {
      if (el.dataset.rise === "in" || el.getBoundingClientRect().top < innerHeight) return;
      el.dataset.rise = "wait";
      io.observe(el);
    });
    return () => { io.disconnect(); document.querySelectorAll<HTMLElement>('[data-rise="wait"]').forEach((el) => { el.dataset.rise = ""; }); };
  }, [path]);
  return null;
}

/** Angka yang menghitung naik sekali. Dari server sudah berisi angka akhirnya. */
export function CountUp({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    let id = 0;
    const start = performance.now(), show = (n: number) => { el.textContent = new Intl.NumberFormat("id-ID").format(n); };
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1400));
      show(Math.round(to * (1 - (1 - t) ** 4)));
      if (t < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(id); show(to); };
  }, [to]);
  return <span ref={ref}>{new Intl.NumberFormat("id-ID").format(to)}</span>;
}

/** Foto produk melayang dari halaman produk ke ikon keranjang. */
export function flyToCart(from: Element | null) {
  const target = document.querySelector(".cart-link");
  if (!from || !target || matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const a = from.getBoundingClientRect(), b = target.getBoundingClientRect(), size = Math.min(a.width, 220);
  const box = document.createElement("div"), img = from.cloneNode(true) as Element;
  box.className = "fly";
  // Produk tanpa foto memakai SVG, dan className pada SVG tidak bisa diisi langsung.
  img.setAttribute("class", "art"); img.removeAttribute("alt"); box.setAttribute("aria-hidden", "true"); box.append(img);
  // Di HP fotonya bisa sudah tergulir ke atas layar, jadi titik berangkatnya dijaga tetap terlihat.
  const x = a.left + (a.width - size) / 2, y = Math.min(Math.max(a.top + (a.height - size) / 2, 90), innerHeight - size - 90);
  Object.assign(box.style, { width: `${size}px`, height: `${size}px`, left: `${x}px`, top: `${y}px` });
  document.body.append(box);
  const dx = b.left + b.width / 2 - (x + size / 2), dy = b.top + b.height / 2 - (y + size / 2);
  box.animate([
    { transform: "none", opacity: 1, borderRadius: "20px" },
    { transform: `translate(${dx * 0.45}px,${dy * 0.35 - 40}px) scale(.6) rotate(-8deg)`, opacity: 1, borderRadius: "50%", offset: 0.5 },
    { transform: `translate(${dx}px,${dy}px) scale(.08) rotate(8deg)`, opacity: 0.4, borderRadius: "50%" },
  ], { duration: 750, easing: "cubic-bezier(.5,0,.3,1)" }).finished.finally(() => box.remove());
}
