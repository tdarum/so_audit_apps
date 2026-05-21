/**
 * POST /api/ia-audit/[sessionId]/photo
 * Attaches photo evidence to an IA finding.
 * Mandatory for: missing, substituted, damaged, unexpected findings.
 */

import { NextRequest, NextResponse } from "next/server";
import { buildPhotoEvidence, requiresPhoto } from "@/services/investigation.service";
import type { IaFinding, UserRole } from "@/types/stock-opname";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const formData = await req.formData();
    const findingId = formData.get("findingId") as string;
    const file = formData.get("file") as File | null;

    if (!findingId || !file) {
      return NextResponse.json({ error: "findingId and file are required" }, { status: 422 });
    }

    const user = await getCurrentUser(req);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const finding = await fetchFinding(findingId);
    if (!finding) return NextResponse.json({ error: "Finding not found" }, { status: 404 });

    // Check mandatory photo rule
    if (requiresPhoto(finding.findingType) && !file) {
      return NextResponse.json(
        { error: `Photo is mandatory for finding type: ${finding.findingType}` },
        { status: 422 }
      );
    }

    // Upload file — replace with your actual storage service (S3, GCS, etc.)
    const fileUrl = await uploadFile(file, sessionId, findingId);

    const photo = buildPhotoEvidence({
      auditSessionId: sessionId,
      findingId,
      fileUrl,
      uploadedBy: user.id,
    });

    await savePhotoEvidence(photo);
    await attachPhotoToFinding(findingId, fileUrl);

    return NextResponse.json({ photo }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

// ─── Stubs ────────────────────────────────────────────────────────────────────

async function getCurrentUser(_req: NextRequest) {
  return { id: "ia-1", name: "Ahmad IA", role: "ia_officer" as UserRole };
}

async function fetchFinding(_findingId: string): Promise<IaFinding | null> {
  return null;
}

async function uploadFile(_file: File, _sessionId: string, _findingId: string): Promise<string> {
  // Replace: upload to S3/GCS and return public URL
  return `https://storage.example.com/ia/${_sessionId}/${_findingId}/${_file.name}`;
}

async function savePhotoEvidence(_photo: ReturnType<typeof buildPhotoEvidence>) {}

async function attachPhotoToFinding(_findingId: string, _fileUrl: string) {}
