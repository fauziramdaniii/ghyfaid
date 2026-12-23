"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
export function AutoForm({ action, className, children }: { action: string; className?: string; children: React.ReactNode }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const go = (form: HTMLFormElement) => {
    const qs = new URLSearchParams([...new FormData(form)].filter(([, v]) => v) as [string, string][]).toString();
    start(() => router.push(action + (qs ? `?${qs}` : ""), { scroll: false }));
  };
  return <form action={action} className={className} aria-busy={busy} onChange={(e) => go(e.currentTarget)} onSubmit={(e) => { e.preventDefault(); go(e.currentTarget); }}>{children}</form>;
}
