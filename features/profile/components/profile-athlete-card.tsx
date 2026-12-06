import { Medal, User } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { ProfileViewModel } from "@/features/profile/types";

export function ProfileAthleteCard({ profile }: { profile: ProfileViewModel }) {
  const isMember = profile.role === "member";
  const statistics = [profile.accuracyStat, profile.sessionStat, profile.postureStat].filter(stat => stat.isAvailable);
  return <Card><CardContent className="flex flex-col items-center gap-2 p-5">
    <div role="img" aria-label={`Avatar ${profile.name}`} className="flex size-20 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold text-primary">{profile.initials}</div>
    <h2 className="max-w-full break-words text-center text-lg font-bold">{profile.name}</h2>
    <p className="max-w-full break-all text-center text-xs text-muted-foreground">{profile.email}</p>
    {isMember && profile.npm !== "-" && profile.npm !== "—" && <p className="text-xs text-muted-foreground">NPM {profile.npm}</p>}
    <div className="mt-2 w-full space-y-2">
      <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3"><User className="mt-0.5 size-4 shrink-0" aria-hidden /><div className="min-w-0"><p className="text-[10px] font-bold uppercase text-muted-foreground">{isMember ? "Peran & Divisi" : "Jabatan"}</p><p className="break-words text-xs font-medium">{profile.roleLabel}</p><p className="break-words text-xs text-muted-foreground">{profile.division}</p></div></div>
      {isMember && <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3"><Medal className="size-4 shrink-0" aria-hidden /><div><p className="text-[10px] font-bold uppercase text-muted-foreground">Tingkatan Sabuk</p><p className="text-xs font-medium">{profile.beltLabel}</p></div></div>}
      {statistics.length > 0 && <dl className="grid grid-cols-2 gap-2">{statistics.map(stat => <div key={stat.label} className="rounded-xl border p-3"><dt className="text-[10px] font-bold uppercase text-muted-foreground">{stat.label}</dt><dd className="text-base font-bold">{stat.value ?? profile.totalSessionsLabel}</dd></div>)}</dl>}
    </div>
  </CardContent></Card>;
}
