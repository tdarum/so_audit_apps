/**
 * GET /api/audit-trail?sessionId=...&branchId=...&auditType=...
 * Returns immutable scan event log with optional filters.
 * Read-only — no mutations allowed on this endpoint.
 */

import { NextRequest, NextResponse } from "next/server";
import type {
  AuditTrailFilter,
  ScanActionType,
  ScanAnomalyType,
  UserRole,
} from "@/types/stock-opname";

export async function GET(req: NextRequest) {
  try {
    const p = req.nextUrl.searchParams;

    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const filter: AuditTrailFilter = {
      sessionId: p.get("sessionId") ?? undefined,
      branchId: p.get("branchId") ?? undefined,
      userId: p.get("userId") ?? undefined,
      auditType: (p.get("auditType") as AuditTrailFilter["auditType"]) ?? undefined,
      actionType: (p.get("actionType") as ScanActionType) ?? undefined,
      anomalyType: (p.get("anomalyType") as ScanAnomalyType) ?? undefined,
      from: p.get("from") ? new Date(p.get("from")!) : undefined,
      to: p.get("to") ? new Date(p.get("to")!) : undefined,
    };

    const rows = await queryAuditTrail(filter);

    return NextResponse.json({ rows, total: rows.length }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── Stubs ────────────────────────────────────────────────────────────────────

async function getCurrentUser(_req: NextRequest) {
  return { id: "user-1", role: "ho" as UserRole };
}

async function queryAuditTrail(_filter: AuditTrailFilter) {
  return [] as import("@/types/stock-opname").AuditTrailRow[];
}
