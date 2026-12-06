import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getProfile } from "@/features/profile/data/get-profile";
import type { ProfileRole } from "@/features/profile/types";
import { ProfileAthleteCard } from "@/features/profile/components/profile-athlete-card";
import { ProfileEditor } from "@/features/profile/components/profile-editor";
import { ProfileSecurityCard } from "@/features/profile/components/profile-security-card";
import { JoinCoachCard } from "@/features/coach-invitations/components/join-coach-card";
import { previewInvitation, acceptInvitation } from "@/features/coach-invitations/actions/invitations";
import { ProfileEmailCard } from "@/features/profile/components/profile-email-card";
import { requestEmailLink, requestEmailVerification } from "@/features/auth/actions/recovery";

export function ProfilePage({ role }: { role: ProfileRole }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5 pt-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Profil & Pengaturan Akun
        </h1>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {role === "coach"
            ? "Kelola identitas kepelatihan, afiliasi perguruan, dan pengaturan keamanan akun pelatih Anda."
            : "Kelola data biomekanika personal, telemetry stream perangkat kamera, dan preferensi akun atlet Anda."}
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <AthleteSection role={role} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <EditorSection role={role} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-64 w-full rounded-2xl" />}>
        <EmailSection role={role} />
      </Suspense>
    </div>
  );
}

async function AthleteSection({ role }: { role: ProfileRole }) {
  const profile = await getProfile(role);
  if (!profile) return null;
  return (
    <>
      <ProfileAthleteCard profile={profile} />
      {role === "member" && (
        <JoinCoachCard
          key={profile.raw.coach?.id ?? "unassigned"}
          coach={profile.raw.coach ?? null}
          previewAction={previewInvitation}
          acceptAction={acceptInvitation}
        />
      )}
    </>
  );
}

async function EditorSection({ role }: { role: ProfileRole }) {
  const profile = await getProfile(role);
  if (!profile) return null;
  return (
    <ProfileEditor profile={profile}>
      <ProfileSecurityCard
        role={role}
        passwordUpdatedLabel={profile.passwordUpdatedLabel}
      />
    </ProfileEditor>
  );
}

async function EmailSection({ role }: { role: ProfileRole }) {
  const profile = await getProfile(role);
  if (!profile) return null;
  return <ProfileEmailCard email={profile.raw.email ?? null} verified={Boolean(profile.raw.emailVerifiedAt)} linkAction={requestEmailLink} verifyAction={requestEmailVerification} />;
}
