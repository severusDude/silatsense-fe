import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CoachSessionDetail } from "@/api";
import { getCoachSessionDetailDto } from "@/features/coach/data/get-member-detail";
import { getSessionReview } from "@/features/coach/data/get-session-review";
import { sessionReviewHref, toSessionFeedback } from "@/features/coach/session-review";

vi.mock("@/features/coach/data/get-member-detail", () => ({ getCoachSessionDetailDto: vi.fn() }));
// The evaluation rendering mapper is tested separately; this suite checks selection and review state.
vi.mock("@/features/coach/data/coach-members-mapper", () => ({ toCoachMemberEvaluationViewModel: (detail: CoachSessionDetail) => ({ session: detail.session }) }));

function detail(id: string, status = "completed"): CoachSessionDetail {
  return {
    session: { id, processingStatus: status, movementSlug: "pukulan", createdAt: "2026-12-02T04:00:00Z", startedAt: null, media: { status: "expired" } },
    evaluation: { id: "evaluation-" + id },
    feedbackDraft: { version: 3, decision: "needs_revision", note: "Catatan khusus sesi lama." },
    review: { revision: 2, decision: "approved", note: "Ulasan terbit sebelumnya." },
  } as unknown as CoachSessionDetail;
}

describe("review a selected Coach session", () => {
  beforeEach(() => vi.resetAllMocks());

  it("loads the exact older session and its draft/version, not the latest session", async () => {
    vi.mocked(getCoachSessionDetailDto).mockResolvedValue(detail("older-12"));
    const result = await getSessionReview("older-12");
    expect(getCoachSessionDetailDto).toHaveBeenCalledExactlyOnceWith("older-12");
    expect(result?.feedback).toMatchObject({ sessionId: "older-12", draftVersion: 3, reviewRevision: 2, decision: "needs_revision", note: "Catatan khusus sesi lama." });
    expect(result?.feedback.sessionLabel).toContain("Pukulan");
    expect(result?.canReview).toBe(true);
  });

  it("does not mix draft or revision between two sessions", () => {
    const first = detail("old");
    const second = { ...detail("new"), feedbackDraft: null, review: null };
    expect(toSessionFeedback(first).note).toBe("Catatan khusus sesi lama.");
    expect(toSessionFeedback(second)).toMatchObject({ sessionId: "new", draftVersion: 0, reviewRevision: 0, note: "", decision: null });
  });

  it("falls back to the published review only when no draft exists", () => {
    expect(toSessionFeedback({ ...detail("old"), feedbackDraft: null })).toMatchObject({ decision: "approved", note: "Ulasan terbit sebelumnya.", reviewRevision: 2 });
  });

  it.each(["queued", "processing", "failed"])("does not offer publication for a %s session", async (status) => {
    vi.mocked(getCoachSessionDetailDto).mockResolvedValue(detail("12", status));
    expect((await getSessionReview("12"))?.canReview).toBe(false);
  });

  it("does not offer publication until an evaluation exists", async () => {
    vi.mocked(getCoachSessionDetailDto).mockResolvedValue({ ...detail("12"), evaluation: null });
    expect((await getSessionReview("12"))?.canReview).toBe(false);
  });

  it("returns not found for unavailable or unauthorized sessions without falling back", async () => {
    vi.mocked(getCoachSessionDetailDto).mockResolvedValue(null);
    expect(await getSessionReview("not-owned")).toBeNull();
    expect(getCoachSessionDetailDto).toHaveBeenCalledTimes(1);
  });

  it("rejects invalid ids without calling the backend", async () => {
    expect(await getSessionReview("")).toBeNull();
    expect(await getSessionReview("a".repeat(129))).toBeNull();
    expect(getCoachSessionDetailDto).not.toHaveBeenCalled();
  });

  it("keeps a session id inside a single safe URL segment", () => {
    expect(sessionReviewHref("session-12")).toBe("/coach/sessions/session-12");
    expect(sessionReviewHref("a/b?x=y")).toBe("/coach/sessions/a%2Fb%3Fx%3Dy");
  });
});
