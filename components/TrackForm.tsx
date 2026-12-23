"use client";
import { useActionState } from "react";
import { track } from "@/app/(shop)/actions";
export function TrackForm() {
  const [error, action, busy] = useActionState(track, null as string | null);
  return (
    <form action={action} className="stack">
      <label>Nomor pesanan<input name="kode" required placeholder="GH-XXXXXXXX" autoCapitalize="characters" /></label>
      <label>Nomor HP<input name="hp" required type="tel" placeholder="0812..." /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={busy}>Lihat pesanan</button>
    </form>
  );
}
