import { Suspense } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RecoveryFlow } from "@/features/auth/components/recovery-flow";
import { requestPasswordReset, confirmPasswordReset, confirmEmail } from "@/features/auth/actions/recovery";
import { getAccessToken } from "@/features/auth/data/session";

export function RecoveryPage({ mode }: { mode: "request" | "reset" | "confirm" }) {
  return <main className="mx-auto w-full max-w-md px-4 py-8">
    <Card><CardHeader><CardTitle className="text-xl">{mode === "request" ? "Lupa Kata Sandi" : mode === "reset" ? "Atur Kata Sandi Baru" : "Konfirmasi Email"}</CardTitle></CardHeader>
      <CardContent className="space-y-5">
        {mode === "confirm" ? <Suspense fallback={<Skeleton className="h-48 w-full" />}><ConfirmSection /></Suspense>
          : <RecoveryFlow mode={mode} submitAction={mode === "request" ? requestPasswordReset : confirmPasswordReset} />}
        <Link href="/sign-in" className="block text-center text-xs text-muted-foreground underline">Halaman masuk</Link>
      </CardContent>
    </Card>
  </main>;
}

async function ConfirmSection() {
  const authenticated = Boolean(await getAccessToken());
  return <RecoveryFlow mode="confirm" authenticated={authenticated} submitAction={confirmEmail} />;
}
