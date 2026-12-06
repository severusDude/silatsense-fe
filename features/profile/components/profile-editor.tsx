"use client";

import type { ReactNode } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSchema, type UpdateProfileInput } from "@/features/profile/schemas";
import type { ProfileViewModel } from "@/features/profile/types";
import { ProfileBiodataForm } from "@/features/profile/components/profile-biodata-form";
import { ProfileCameraCard } from "@/features/profile/components/profile-camera-card";
import { ProfileLogoutButton } from "@/features/profile/components/profile-logout-button";
import { ProfileSaveAction } from "@/features/profile/components/profile-save-action";

export function ProfileEditor({
  profile,
  children,
}: {
  profile: ProfileViewModel;
  children: ReactNode;
}) {
  const methods = useForm<UpdateProfileInput>({
    resolver: zodResolver(profileSchema),
    mode: "onChange",
    criteriaMode: "firstError",
    defaultValues: {
      role: profile.role,
      name: profile.name,
      title: profile.title,
      division: profile.division,
      nim: profile.npm !== "-" ? profile.npm : "",
      email: profile.email !== "Email belum ditautkan" ? profile.email : "",
    },
  });

  return (
    <FormProvider {...methods}>
      <div className="flex flex-col gap-4">
        <ProfileBiodataForm role={profile.role} />
        {profile.role === "member" ? (
          <ProfileCameraCard />
        ) : null}
        {children}
        <div className="flex flex-col gap-2 pt-2">
          <ProfileSaveAction role={profile.role} />
          <ProfileLogoutButton />
        </div>
      </div>
    </FormProvider>
  );
}
