"use client";
export default function ErrorPage({ reset }: { reset: () => void }) { return <main className="wrap sec empty"><h1>Halaman gagal dimuat</h1><p>Ada gangguan di server. Coba muat lagi.</p><button className="btn" onClick={reset}>Coba lagi</button></main>; }
