/**
 * POST /api/ia-audit/[sessionId]/submit
 * Finalises an IA audit session and generates the result report.
 * Triggers escalation Slack alert if discrepancy threshold exceeded.
 */

import { NextRequest, NextResponse } from "next/server";
import { submitIaAudit } from "@/services/ia-audit.service";
import { sendSlackAlert } from "@/services/slack-notification.service";
import type { IaAuditSession, IaFinding, UserRole } from "@/types/stock-opname";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;

    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const session = await fetchIaSession(sessionId);
    if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });
    if (session.status === "submitted" || session.status === "escalated") {
      return NextResponse.json({ error: "Session already submitted" }, { status: 409 });
    }

    const findings = await fetchFindings(sessionId);
    const result = submitIaAudit(session, findings);

    await persistIaSession(result.session);

    // Slack alert on escalation
    if (result.escalationRecommended) {
      const branchName = await fetchBranchName(session.branchId);
      await sendSlackAlert(process.env.SLACK_WEBHOOK_URL!, {
        text: `🚨 IA Audit Eskalasi — ${branchName}`,
        blocks: [
          {
            type: "header",
            text: { type: "plain_text", text: `🚨 IA Audit Memerlukan Eskalasi` },
          },
          {
            type: "section",
            fields: [
              { type: "mrkdwn", text: `*Cabang:* ${branchName}` },
              { type: "mrkdwn", text: `*Tipe Audit:* ${session.auditType === "sampling" ? "Sampling Visit" : "End-to-End Verification"}` },
              { type: "mrkdwn", text: `*Discrepancy Rate:* ${result.discrepancyRate}%` },
              { type: "mrkdwn", text: `*Mismatch:* ${result.mismatchCount}` },
              { type: "mrkdwn", text: `*IA Officer:* ${session.iaOfficerName}` },
              { type: "mrkdwn", text: `*Rekomendasi:* End-to-End Audit` },
            ],
          },
        ],
      }).catch(() => {});
    }

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

// ─── Stubs ────────────────────────────────────────────────────────────────────

async function getCurrentUser(_req: NextRequest) {
  return { id: "ia-1", name: "Ahmad IA", role: "ia_officer" as UserRole };
}

async function fetchIaSession(_sessionId: string): Promise<IaAuditSession | null> {
  return null;
}

async function fetchFindings(_sessionId: string): Promise<IaFinding[]> {
  return [];
}

async function persistIaSession(_session: IaAuditSession) {}

async function fetchBranchName(_branchId: string): Promise<string> {
  return "Unknown Branch";
}
