"use client";

import { useRef, useState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { emailLinkSchema, emailVerificationSchema, recoveryError } from "@/features/auth/recovery-schemas";
import type { ActionResult } from "@/features/profile/types";
type Props = { email: string | null; verified: boolean; linkAction: (input: unknown) => Promise<ActionResult<{ success: true }>>; verifyAction: (input: unknown) => Promise<ActionResult<{ success: true }>> };

export function ProfileEmailCard({ email, verified, linkAction, verifyAction }: Props) {
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const locked = useRef(false);
  async function send(verification: boolean) {
    if (locked.current) return;
    const input = verification ? { currentPassword: password } : { email: newEmail.trim(), currentPassword: password };
    const parsed = (verification ? emailVerificationSchema : emailLinkSchema).safeParse(input);
    if (!parsed.success) { setMessage(parsed.error.issues[0].message); return; }
    locked.current = true; setBusy(true); setMessage("");
    try {
      const result = await (verification ? verifyAction : linkAction)(parsed.data);
      if (result.ok) { setPassword(""); setMessage("Jika memenuhi syarat, tautan konfirmasi dikirim ke email tujuan. Periksa kotak masuk dan spam. Tautan berlaku 24 jam; permintaan baru membatalkan tautan sebelumnya."); }
      else setMessage(result.error.message);
    } catch { setMessage(recoveryError()); }
    finally { locked.current = false; setBusy(false); }
  }
  return <Card><CardHeader><CardTitle className="flex items-center gap-2 text-sm"><Mail className="size-4" aria-hidden />Email & Pemulihan Akun</CardTitle></CardHeader>
    <CardContent className="space-y-4">
      <div className="rounded-xl bg-muted/50 p-3"><p className="break-all text-sm font-medium">{email ?? "Email belum ditautkan"}</p><p className="mt-1 text-xs text-muted-foreground">{email ? verified ? "Email terverifikasi — dapat digunakan untuk reset kata sandi." : "Belum diverifikasi — verifikasi agar reset kata sandi dapat digunakan." : "Tautkan dan verifikasi email untuk memulihkan akses saat lupa kata sandi."}</p></div>
      <form onSubmit={event => { event.preventDefault(); void send(false); }} className="space-y-3">
        <fieldset disabled={busy} className="space-y-3">
          <div className="space-y-1.5"><label htmlFor="recovery-email" className="text-xs font-medium">Email baru / email pemulihan</label><Input id="recovery-email" type="email" autoComplete="email" maxLength={254} value={newEmail} onChange={event => setNewEmail(event.target.value)} /></div>
          <div className="space-y-1.5"><label htmlFor="email-current-password" className="text-xs font-medium">Kata sandi saat ini</label><Input id="email-current-password" type="password" autoComplete="current-password" maxLength={128} value={password} onChange={event => setPassword(event.target.value)} /></div>
          <div className="flex flex-wrap gap-2"><Button type="submit" variant="outline" disabled={busy} className="text-xs">{busy ? "Memproses…" : "Kirim tautan email baru"}</Button>
            {email && !verified && <Button type="button" variant="secondary" className="text-xs" disabled={busy} onClick={() => void send(true)}>Verifikasi email saat ini</Button>}
          </div>
        </fieldset>
        <p className="text-xs leading-relaxed text-muted-foreground">Email baru berlaku setelah dikonfirmasi dari kotak masuk. Setelah penggantian email berhasil, kamu harus masuk kembali.</p>
        <p role="status" aria-live="polite" className="break-words text-sm">{message}</p>
      </form>
    </CardContent>
  </Card>;
}
