import "server-only";

import { getCoachSessionDetailDto } from "@/features/coach/data/get-member-detail";
import { coachSessionIdSchema } from "@/features/coach/schemas";
import { toCoachMemberEvaluationViewModel } from "@/features/coach/data/coach-members-mapper";
import { toSessionFeedback } from "@/features/coach/session-review";

export async function getSessionReview(sessionId: string) {
  const parsed = coachSessionIdSchema.safeParse(sessionId);
  if (!parsed.success) return null;
  const detail = await getCoachSessionDetailDto(parsed.data);
  if (!detail) return null;
  return {
    session: detail.session,
    evaluation: toCoachMemberEvaluationViewModel(detail),
    feedback: toSessionFeedback(detail),
    canReview: detail.session.processingStatus === "completed" && detail.evaluation !== null,
  };
}
