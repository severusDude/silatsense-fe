"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Copy, TicketPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { invitationError } from "@/features/coach-invitations/schemas";
import type { InvitationOut, InvitationPage } from "@/api";
import type { ActionResult } from "@/features/profile/types";

type Props = {
  invitations: ActionResult<InvitationPage>;
  cursor?: string;
  createAction: (input: { expiresInDays: number }, key: string) => Promise<ActionResult<InvitationOut>>;
  revokeAction: (id: string) => Promise<ActionResult<InvitationOut>>;
};
const statusLabels = { active: "Aktif", expired: "Kedaluwarsa", revoked: "Dicabut", invalidated: "Tidak berlaku" };

export function CoachInvitationsCard({ invitations, cursor, createAction, revokeAction }: Props) {
  const router = useRouter();
  const [days, setDays] = useState(7);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const locked = useRef(false);
  const keys = useRef(new Map<number, string>());
  const create = useMutation({ mutationFn: ({ days, key }: { days: number; key: string }) => createAction({ expiresInDays: days }, key), retry: false });
  const revoke = useMutation({ mutationFn: revokeAction, retry: false });
  const busy = create.isPending || revoke.isPending;
  const created = create.data?.ok ? create.data.data : null;
  const revoked = revoke.data?.ok ? revoke.data.data : null;
  const items = invitations.ok ? invitations.data.items : [];
  const visible = created && !items.some((item) => item.id === created.id) ? [created, ...items] : items;

  async function mutate(id?: string) {
    if (locked.current) return;
    locked.current = true;
    setMessage("");
    try {
      let result: ActionResult<InvitationOut>;
      if (id) result = await revoke.mutateAsync(id);
      else {
        const key = keys.current.get(days) ?? crypto.randomUUID();
        keys.current.set(days, key);
        result = await create.mutateAsync({ days, key });
        if (result.ok) keys.current.delete(days);
      }
      if (result.ok) { setMessage(id ? "Kode undangan telah dicabut." : "Kode siap dibagikan kepada calon anak didik."); setConfirm(null); router.refresh(); }
      else setMessage(result.error.message);
    } catch { setMessage(invitationError()); }
    finally { locked.current = false; }
  }

  async function copy(code: string) {
    try { await navigator.clipboard.writeText(code); setMessage("Kode disalin."); }
    catch { setMessage("Kode belum tersalin. Pilih teks kode lalu salin secara manual."); }
  }

  return (
    <section aria-labelledby="coach-invitations-title" className="min-w-0 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><TicketPlus className="size-5" aria-hidden /></span>
        <div><h2 id="coach-invitations-title" className="font-semibold">Undang Anak Didik</h2><p className="text-xs text-muted-foreground">Bagikan kode agar Member dapat bergabung.</p></div>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">Member memasukkan kode di Profil → Coach Saya. Satu kode dapat dipakai beberapa Member sampai kedaluwarsa atau dicabut.</p>
      <form onSubmit={(event) => { event.preventDefault(); void mutate(); }} className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-0 flex-col gap-1.5"><label htmlFor="invitation-expiry" className="text-xs font-medium">Masa berlaku</label>
          <select id="invitation-expiry" value={days} disabled={busy} onChange={(event) => { setDays(Number(event.target.value)); setMessage(""); }} className="h-11 rounded-xl border bg-background px-3 text-sm">
            {[7, 14, 30].map((value) => <option key={value} value={value}>{value} hari</option>)}
          </select>
        </div>
        <Button type="submit" disabled={busy || !invitations.ok}>{create.isPending ? "Membuat…" : "Buat kode undangan"}</Button>
      </form>
      {!invitations.ok && <div className="mt-4 space-y-2"><p role="alert" className="text-sm text-destructive">{invitations.error.message}</p><Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => router.refresh()}>Muat ulang daftar</Button></div>}
      {invitations.ok && visible.length === 0 && <p className="mt-4 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">Belum ada kode undangan. Buat kode pertama untuk mengundang anak didik.</p>}
      <ul className="mt-4 space-y-3">
        {visible.map((original) => {
          const item = revoked?.id === original.id ? revoked : original;
          return <li key={item.id} className="min-w-0 rounded-xl border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><code className="min-w-0 select-all break-all text-base font-semibold tracking-wider">{item.code?.replace(/[\s-]/g, "").match(/.{1,4}/g)?.join("-") ?? "Kode tidak tersedia"}</code>
              <span className={`rounded-full px-2 py-1 text-xs ${item.status === "active" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>{statusLabels[item.status]}</span></div>
            <p className="mt-2 text-xs text-muted-foreground">Berlaku sampai {new Date(item.expiresAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB</p>
            {(item.status === "active" || item.status === "invalidated") && <div className="mt-3 flex flex-wrap gap-2">
              {item.status === "active" && item.code && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void copy(item.code!)}><Copy aria-hidden /> Salin kode</Button>}
              {confirm === item.id ? <><p className="w-full text-xs">Cabut kode ini? Member yang sudah bergabung tetap menjadi anak didik.</p><Button type="button" size="sm" variant="destructive" disabled={busy} onClick={() => void mutate(item.id)}>{revoke.isPending ? "Mencabut…" : "Ya, cabut kode"}</Button><Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => setConfirm(null)}>Batal</Button></>
                : <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => setConfirm(item.id)}>Cabut kode</Button>}
            </div>}
          </li>;
        })}
      </ul>
      {(cursor || (invitations.ok && invitations.data.nextCursor)) && <nav aria-label="Halaman kode undangan" className="mt-4 flex flex-wrap gap-4 text-sm text-primary">
        {cursor && <Link href="/coach/members">Halaman pertama</Link>}
        {invitations.ok && invitations.data.nextCursor && <Link href={`/coach/members?invitationCursor=${encodeURIComponent(invitations.data.nextCursor)}`}>Kode berikutnya →</Link>}
      </nav>}
      <p role="status" aria-live="polite" className="mt-3 break-words text-sm">{message}</p>
    </section>
  );
}
