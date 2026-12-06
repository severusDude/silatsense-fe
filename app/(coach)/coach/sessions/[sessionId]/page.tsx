import { SessionReviewPage } from "@/features/coach/pages/session-review-page";

export default async function Page({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  return <SessionReviewPage sessionId={sessionId} />;
}
