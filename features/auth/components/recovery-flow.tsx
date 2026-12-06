"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { recoveryFragment, recoveryError, resetPasswordSchema } from "@/features/auth/recovery-schemas";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import type { ActionResult } from "@/features/profile/types";

function subscribe(callback: () => void) { window.addEventListener("hashchange", callback); return () => window.removeEventListener("hashchange", callback); }
const emptySubscribe = () => () => {};
type Result = Promise<ActionResult<{ success: true }>>;
type Props = { mode: "request" | "reset" | "confirm"; authenticated?: boolean; submitAction: (input: unknown) => Result };

export function RecoveryFlow({ mode, authenticated = false, submitAction }: Props) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [signedIn, setSignedIn] = useState(authenticated);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [completedPurpose, setCompletedPurpose] = useState<"reset" | "link" | "verify" | null>(null);
  const [message, setMessage] = useState("");
  const locked = useRef(false);
  const fragment = recoveryFragment(hash);
  const valid = fragment && (mode === "reset" ? fragment.purpose === "reset" : fragment.purpose !== "reset");

  async function submit() {
    if (locked.current) return;
    if (mode !== "request" && !valid) return;
    const payload = mode === "request" ? { identifier } : mode === "reset"
      ? { token: fragment!.token, newPassword: password, confirmPassword: confirmation }
      : { purpose: fragment!.purpose, token: fragment!.token };
    if (mode === "reset") {
      const parsed = resetPasswordSchema.safeParse(payload);
      if (!parsed.success) { setMessage(parsed.error.issues[0].message); return; }
    }
    locked.current = true; setBusy(true); setMessage("");
    try {
      const result = await submitAction(payload);
      if (result.ok) {
        setSuccess(true); setCompletedPurpose(fragment?.purpose ?? null); setPassword(""); setConfirmation("");
        if (mode !== "request") window.history.replaceState(null, "", window.location.pathname);
      } else {
        setMessage(result.error.message);
        if (result.error.code === "unauthenticated") setSignedIn(false);
      }
    } catch { setMessage(recoveryError()); }
    finally { locked.current = false; setBusy(false); }
  }

  if (success) return <div className="space-y-4">
    <p role="status" className="rounded-xl bg-primary/5 p-4 text-sm leading-relaxed">{mode === "request"
      ? "Jika akun memiliki email terverifikasi dan memenuhi syarat, instruksi reset akan dikirim. Periksa kotak masuk dan spam. Tautan reset berlaku 30 menit."
      : mode === "reset" ? "Kata sandi berhasil diperbarui. Masuk kembali menggunakan kata sandi baru."
      : completedPurpose === "verify" ? "Email berhasil diverifikasi. Email ini dapat digunakan untuk pemulihan kata sandi."
      : "Email berhasil diperbarui dan diverifikasi. Masuk kembali untuk melanjutkan."}</p>
    <Link href={mode === "confirm" && completedPurpose === "verify" ? "/profil" : "/sign-in"} className="text-sm font-medium text-primary underline">{mode === "confirm" && completedPurpose === "verify" ? "Kembali ke Profil" : "Kembali ke halaman masuk"}</Link>
  </div>;
  if (mode !== "request" && !mounted) return <p role="status" className="text-sm text-muted-foreground">Memeriksa tautan…</p>;
  if (mode !== "request" && !valid) return <div className="space-y-3"><p role="alert" className="text-sm">Tautan tidak valid. Buka tautan lengkap dari email yang diterima.</p><Link href={mode === "reset" ? "/forgot-password" : "/profil"} className="text-sm text-primary underline">Minta tautan baru</Link></div>;
  if (mode === "confirm" && !signedIn) return <div className="space-y-4"><p className="text-sm">Masuk ke akun pemilik tautan untuk mengonfirmasi email.</p><SignInForm onSignedIn={() => setSignedIn(true)} /></div>;

  return <form onSubmit={(event) => { event.preventDefault(); void submit(); }} className="space-y-4">
    <fieldset disabled={busy} className="space-y-4">
      {mode === "request" ? <div className="space-y-2"><label htmlFor="recovery-identifier" className="text-sm font-medium">NPM atau email terverifikasi</label><Input id="recovery-identifier" autoComplete="username" required maxLength={254} value={identifier} onChange={event => setIdentifier(event.target.value)} /><p className="text-xs text-muted-foreground">Akun harus memiliki email terverifikasi. Jika belum, hubungi pengelola UKM.</p></div> : mode === "reset" ? <>
        <div className="space-y-2"><label htmlFor="recovery-password" className="text-sm font-medium">Kata sandi baru</label><Input id="recovery-password" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={password} onChange={event => setPassword(event.target.value)} /></div>
        <div className="space-y-2"><label htmlFor="recovery-confirm" className="text-sm font-medium">Ulangi kata sandi baru</label><Input id="recovery-confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={confirmation} onChange={event => setConfirmation(event.target.value)} /></div>
      </> : <p className="text-sm text-muted-foreground">Konfirmasi hanya jika kamu meminta perubahan ini. Penggantian email akan mengakhiri sesi login akun.</p>}
      <Button type="submit" className="w-full" disabled={busy}>{busy ? "Memproses…" : mode === "request" ? "Kirim tautan reset" : mode === "reset" ? "Simpan kata sandi baru" : "Konfirmasi email"}</Button>
    </fieldset>
    <p role="status" aria-live="polite" className="break-words text-sm text-destructive">{message}</p>
  </form>;
}
