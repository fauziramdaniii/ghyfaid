"use client";
import { useActionState } from "react";
import { resetLink } from "@/app/admin/actions";
export function ResetLink({ id, phone }: { id: number; phone: string }) {
  const [url, action, busy] = useActionState(resetLink, "");
  if (url) return <><a href={`https://wa.me/${phone}?text=${encodeURIComponent(`Tautan untuk membuat password baru Ghyfa ID, berlaku 24 jam: ${url}`)}`} target="_blank" rel="noreferrer">Kirim lewat WhatsApp</a><br /><small>Berlaku 24 jam, sekali pakai</small></>;
  return <form action={action}><input type="hidden" name="id" value={id} /><button className="link" disabled={busy}>Buat tautan password</button></form>;
}
