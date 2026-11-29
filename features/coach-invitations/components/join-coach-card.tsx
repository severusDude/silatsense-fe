"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { UserRoundCheck, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { invitationCodeSchema, invitationError } from "@/features/coach-invitations/schemas";
import type { CoachIdentity, InvitationJoined, InvitationPreview } from "@/api";
import type { ActionResult } from "@/features/profile/types";

type Props = {
  coach: CoachIdentity | null;
  previewAction: (code: string) => Promise<ActionResult<InvitationPreview>>;
  acceptAction: (code: string, key: string) => Promise<ActionResult<InvitationJoined>>;
};

export function JoinCoachCard({ coach, previewAction, acceptAction }: Props) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [preview, setPreview] = useState<InvitationPreview | null>(null);
  const [joined, setJoined] = useState<InvitationJoined | null>(null);
  const [message, setMessage] = useState("");
  const locked = useRef(false);
  const keys = useRef(new Map<string, string>());
  const check = useMutation({ mutationFn: previewAction, retry: false });
  const accept = useMutation({ mutationFn: ({ code, key }: { code: string; key: string }) => acceptAction(code, key), retry: false });
  const busy = check.isPending || accept.isPending;
  const current = joined?.coach ?? coach;

  async function run(join: boolean) {
    if (locked.current) return;
    const parsed = invitationCodeSchema.safeParse(code);
    if (!parsed.success) { setMessage(parsed.error.issues[0].message); return; }
    if (join && (!preview?.canJoin || preview.transferRequired)) return;
    locked.current = true;
    setMessage("");
    try {
      if (join) {
        const key = keys.current.get(parsed.data) ?? crypto.randomUUID();
        keys.current.set(parsed.data, key);
        const result = await accept.mutateAsync({ code: parsed.data, key });
        if (result.ok) { setJoined(result.data); setPreview(null); router.refresh(); }
        else {
          setMessage(result.error.message);
          if (["invalid_invitation", "assignment_changed", "coach_already_assigned"].includes(result.error.code ?? "")) setPreview(null);
        }
      } else {
        setPreview(null);
        const result = await check.mutateAsync(parsed.data);
        if (result.ok) setPreview(result.data);
        else setMessage(result.error.message);
      }
    } catch { setMessage(invitationError()); }
    finally { locked.current = false; }
  }

  return (
    <section aria-labelledby="join-coach-title" className="min-w-0 rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="rounded-xl bg-primary/10 p-2.5 text-primary"><UsersRound className="size-5" aria-hidden /></span>
        <div><h2 id="join-coach-title" className="font-semibold">Coach Saya</h2><p className="text-xs text-muted-foreground">Terhubung dengan pelatihmu di SilatSense.</p></div>
      </div>
      {current ? (
        <div className="rounded-xl bg-muted/50 p-4">
          <div className="flex items-start gap-2"><UserRoundCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden /><p className="min-w-0 break-words text-sm font-medium">{current.fullName}</p></div>
          {joined && <p role="status" className="mt-2 text-sm text-primary">Berhasil bergabung sebagai anak didik.</p>}
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Kamu sudah terhubung dengan Coach ini. Untuk pindah Coach, hubungi pengelola.</p>
        </div>
      ) : (
        <form onSubmit={(event) => { event.preventDefault(); void run(false); }} className="space-y-3">
          <p className="text-sm text-muted-foreground">Minta kode undangan kepada Coach, lalu periksa nama pelatih sebelum bergabung.</p>
          <label htmlFor="coach-invitation-code" className="block text-sm font-medium">Kode undangan</label>
          <Input id="coach-invitation-code" value={code} disabled={busy} maxLength={48} autoComplete="off" autoCapitalize="characters" spellCheck={false}
            placeholder="ABCD-EFGH-IJKL-MNOP" className="font-mono uppercase tracking-wider"
            aria-describedby="invitation-feedback"
            onChange={(event) => { setCode(event.target.value); setPreview(null); setMessage(""); }} />
          <Button type="submit" variant="outline" disabled={busy || !code.trim()} className="w-full sm:w-auto">{check.isPending ? "Memeriksa…" : "Periksa Coach"}</Button>
          {preview && (
            <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
              <div><p className="text-xs text-muted-foreground">Undangan dari</p><p className="break-words font-semibold">{preview.coach.fullName}</p>{preview.coach.title && <p className="break-words text-xs text-muted-foreground">{preview.coach.title}</p>}</div>
              <p className="text-xs text-muted-foreground">Berlaku sampai {new Date(preview.expiresAt).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB.</p>
              {preview.canJoin && !preview.transferRequired ? <Button type="button" disabled={busy} onClick={() => void run(true)} className="w-full sm:w-auto">{accept.isPending ? "Menghubungkan…" : "Gabung dengan Coach"}</Button>
                : <p className="text-sm">{invitationError(preview.reason ?? "coach_already_assigned")}</p>}
            </div>
          )}
          <p id="invitation-feedback" role="status" aria-live="polite" className="break-words text-sm text-destructive">{message}</p>
        </form>
      )}
    </section>
  );
}
