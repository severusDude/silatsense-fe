import type { CoachSessionDetail } from "@/api";
import { PILAR_NAMES } from "@/components/shared/silat-reference";
import { formatDateTimeId } from "@/features/member/data/format";
import type { CoachMemberDetailViewModel } from "@/features/coach/types";

export function sessionReviewHref(sessionId: string) {
  return `/coach/sessions/${encodeURIComponent(sessionId)}`;
}

export function toSessionFeedback(detail: CoachSessionDetail): CoachMemberDetailViewModel["feedback"] {
  return {
    sessionId: detail.session.id,
    sessionLabel: `${PILAR_NAMES[detail.session.movementSlug]} · ${formatDateTimeId(detail.session.startedAt ?? detail.session.createdAt)}`,
    draftVersion: detail.feedbackDraft?.version ?? 0,
    reviewRevision: detail.review?.revision ?? 0,
    decision: detail.feedbackDraft?.decision ?? detail.review?.decision ?? null,
    note: detail.feedbackDraft?.note ?? detail.review?.note ?? "",
  };
}
