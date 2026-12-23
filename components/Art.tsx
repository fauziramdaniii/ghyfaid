function mix(hex: string, to: number, amt: number) {
  return "#" + [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(c + (to - c) * amt).toString(16).padStart(2, "0");
  }).join("");
}

/** Foto produk. Selama foto asli belum ada, tampil gambar kain sesuai warna varian. */
export function Art({ src, color, kind, alt, eager }: { src?: string | null; color: string; kind: string; alt: string; eager?: boolean }) {
  if (src) return <img className="art" src={src} alt={alt} width={800} height={800} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} />;
  const dark = mix(color, 0, 0.28), deep = mix(color, 0, 0.45), light = mix(color, 255, 0.24), bg = mix(color, 255, 0.82), bg2 = mix(color, 255, 0.66);
  return (
    <svg className="art" viewBox="0 0 400 500" role="img" aria-label={alt} preserveAspectRatio="xMidYMid slice">
      <rect width="400" height="500" fill={bg} />
      <ellipse cx="200" cy="452" rx="150" ry="16" fill={bg2} />
      {kind === "segi-empat" ? (
        <g>
          <path d="M70 130 L330 130 L330 390 L70 390Z" fill={color} />
          <path d="M330 130 L330 390 L70 390Z" fill={dark} />
          <path d="M330 130 L330 390 L200 260Z" fill={color} />
          <path d="M70 390 L330 390 L200 236Z" fill={light} />
          <path d="M92 381 L308 381 L200 253Z" fill="none" stroke={color} strokeWidth="2" />
          <path d="M80 140 H318" stroke={light} strokeWidth="2" />
        </g>
      ) : kind === "pashmina" ? (
        <g>
          <path d="M60 92 H340" stroke={deep} strokeWidth="7" strokeLinecap="round" opacity=".55" />
          <path d="M108 90 C104 210 116 320 98 440 C150 452 250 452 302 440 C286 320 298 210 292 90Z" fill={color} />
          <path d="M142 90 C132 220 158 320 136 446 C150 448 160 449 172 449 C186 320 160 220 172 90Z" fill={dark} />
          <path d="M204 90 C196 210 218 330 204 450 C214 450 222 450 230 449 C240 330 216 210 226 90Z" fill={light} />
          <path d="M256 90 C250 220 274 320 262 446 C276 444 290 442 302 440 C286 320 298 210 292 90Z" fill={dark} />
          <path d="M108 90 C150 78 250 78 292 90 C250 108 150 108 108 90Z" fill={light} />
        </g>
      ) : (
        <g>
          <path d="M200 62 C112 62 96 150 100 226 C104 296 70 344 58 424 C120 462 280 462 342 424 C330 344 296 296 300 226 C304 150 288 62 200 62Z" fill={color} />
          <path d="M200 112 C150 112 142 166 146 208 C150 252 176 280 200 280 C224 280 250 252 254 208 C258 166 250 112 200 112Z" fill={deep} />
          <path d="M200 128 C160 128 156 172 159 208 C163 246 182 270 200 270 C218 270 237 246 241 208 C244 172 240 128 200 128Z" fill={bg2} />
          <path d="M146 232 C160 290 206 310 262 300 C216 336 132 326 108 262Z" fill={light} />
          {kind !== "inner" && <path d="M122 330 C116 372 112 410 116 444 C130 447 142 449 156 450 C146 410 144 370 150 336Z M262 334 C272 372 270 412 262 449 C278 447 292 444 304 440 C304 400 296 362 286 326Z" fill={dark} />}
        </g>
      )}
    </svg>
  );
}
