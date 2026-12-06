import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { getSessionReview } from "@/features/coach/data/get-session-review";
import { LatestEvaluationSection } from "@/features/coach/components/latest-evaluation";
import { MemberFeedbackCard } from "@/features/coach/components/member-feedback-card";

export function SessionReviewPage({ sessionId }: { sessionId: string }) {
  return <div className="flex min-w-0 flex-col gap-5">
    <div className="space-y-2">
      <Link href="/coach/members" className={buttonVariants({ variant: "outline", size: "sm" })}>← Daftar anak didik</Link>
      <h1 className="text-xl font-bold">Ulasan Sesi Latihan</h1>
      <p className="text-xs text-muted-foreground">Catatan dan keputusan disimpan untuk sesi yang dibuka ini.</p>
    </div>
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
      <SessionSection sessionId={sessionId} />
    </Suspense>
  </div>;
}

async function SessionSection({ sessionId }: { sessionId: string }) {
  const data = await getSessionReview(sessionId);
  if (!data) notFound();
  return <>
    <p className="break-all rounded-xl bg-muted/50 p-3 text-xs">Sesi #{data.session.id} · {data.feedback.sessionLabel}</p>
    {data.evaluation.available && <LatestEvaluationSection evaluation={data.evaluation} />}
    {data.canReview ? <MemberFeedbackCard
      key={data.session.id}
      memberName="ini" feedback={data.feedback}
    /> : <p role="status" className="rounded-xl border p-4 text-sm text-muted-foreground">
      {data.session.processingStatus === "failed" ? "Analisis sesi ini gagal. Ulasan dapat diterbitkan setelah atlet mengunggah ulang dan analisis berhasil." : "Analisis sesi ini belum selesai. Ulasan dapat diterbitkan setelah evaluasi tersedia."}
    </p>}
  </>;
}
