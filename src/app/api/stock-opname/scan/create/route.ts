/**
 * POST /api/stock-opname/scan/create
 * Creates a new scan-based SO session for the authenticated user's branch.
 * Enforces window gating, duplicate session guard, and role access.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  buildNewScanSession,
  assertNoDuplicateSession,
  assertWindowIsOpen,
  computeProgress,
} from "@/services/scan-so-session.service";
import { getSubmissionWindow } from "@/lib/submission-window";
import type { CreateScanSORequest, CreateScanSOResponse, ExpectedCollateral } from "@/types/stock-opname";

interface CreateScanSORequestExtended extends CreateScanSORequest {
  isTesting?: boolean;
}

export async function POST(req: NextRequest) {
  try {
    const body: CreateScanSORequestExtended = await req.json();
    const { branchId, windowType, isTesting } = body;

    // ── Auth / session — replace with your actual auth helper ────────────────
    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // ── Role gate: FL can only create for own branch ──────────────────────────
    if (user.role === "fl" && user.branchId !== branchId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (user.role === "kanit") {
      return NextResponse.json({ error: "Kanit cannot create stock opname" }, { status: 403 });
    }

    // ── Window gate — bypassed in dev or when isTesting=true ────────────────
    const ignoreTimeLimit =
      process.env.NODE_ENV !== "production" ||
      user.role === "ho" ||
      isTesting === true;
    assertWindowIsOpen(windowType, ignoreTimeLimit);

    // ── Fetch existing sessions for duplicate guard ───────────────────────────
    const existingSessions = await fetchActiveScanSessions(branchId);
    assertNoDuplicateSession(existingSessions, branchId, windowType);

    // ── Generate expected collateral list from system stock ───────────────────
    const expectedCollateral = await fetchExpectedCollateral(branchId);
    const expectedIds = expectedCollateral.map((c) => c.sbgId);

    // ── Build session ─────────────────────────────────────────────────────────
    const session = buildNewScanSession({
      branchId,
      windowType,
      userId: user.id,
      userRole: user.role,
      expectedCollateralIds: expectedIds,
    });

    // ── Persist — replace with your actual DB write ───────────────────────────
    await saveScanSession(session);
    await saveExpectedCollateral(session.sessionId, expectedCollateral);

    const window = getSubmissionWindow();
    const progress = computeProgress(session);

    const response: CreateScanSOResponse = {
      session,
      expectedCollateral,
      progress,
      window,
    };

    return NextResponse.json(response, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

// ─── Stubs — replace with real DB/auth implementations ───────────────────────

async function getCurrentUser(_req: NextRequest) {
  // Replace: extract from session cookie / JWT
  return { id: "user-1", role: "fl" as import("@/types/stock-opname").UserRole, branchId: "branch-1" };
}

async function fetchActiveScanSessions(_branchId: string) {
  // Replace: query DB for draft sessions on this branch
  return [];
}

async function fetchExpectedCollateral(_branchId: string): Promise<ExpectedCollateral[]> {
  // Replace: query System Stock filtered by branch + active SBG status
  return [
    {
      sbgId: "SBG-FAT-001",
      branchId: "branch-1",
      category: "Handphone",
      itemType: "barang_gadai",
      sbgStatus: "active",
      verified: false,
      customerName: "Budi Santoso",
      description: "Samsung Galaxy S23 Ultra 256GB Black",
      barcode: "BC-FAT-001-2024",
    },
    {
      sbgId: "SBG-FAT-002",
      branchId: "branch-1",
      category: "Laptop",
      itemType: "barang_gadai",
      sbgStatus: "active",
      verified: false,
      customerName: "Siti Rahayu",
      description: "MacBook Air M2 13 inch Space Gray",
      barcode: "BC-FAT-002-2024",
    },
    {
      sbgId: "SBG-FAT-003",
      branchId: "branch-1",
      category: "Handphone",
      itemType: "barang_titip",
      sbgStatus: "active",
      verified: false,
      customerName: "Ahmad Fauzi",
      description: "iPhone 14 Pro Max 128GB Deep Purple",
      barcode: "BC-FAT-003-2024",
    },
    {
      sbgId: "SBG-FAT-004",
      branchId: "branch-1",
      category: "Smartwatch",
      itemType: "barang_gadai",
      sbgStatus: "active",
      verified: false,
      customerName: "Dewi Lestari",
      description: "Apple Watch Series 9 45mm",
      barcode: "BC-FAT-004-2024",
    },
    {
      sbgId: "SBG-FAT-005",
      branchId: "branch-1",
      category: "Game Console",
      itemType: "barang_titip",
      sbgStatus: "active",
      verified: false,
      customerName: "Eko Prasetyo",
      description: "PlayStation 5 Disc Edition",
      barcode: "BC-FAT-005-2024",
    },
  ];
}

async function saveScanSession(_session: ReturnType<typeof buildNewScanSession>) {
  // Replace: insert into scan_stock_opname table
}

async function saveExpectedCollateral(
  _sessionId: string,
  _collateral: ExpectedCollateral[]
) {
  // Replace: bulk insert into expected_collateral table
}
