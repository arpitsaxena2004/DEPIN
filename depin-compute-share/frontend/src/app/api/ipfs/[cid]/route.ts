import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

const LOCAL_IPFS_DIR = path.resolve(process.cwd(), "..", "local_ipfs");
const WORKER_WORK_DIR = path.resolve(process.cwd(), "..", "worker", "work");

function detectContentType(buffer: Buffer): string {
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return "image/png";
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (buffer.length >= 4 && buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
    return "image/gif";
  }
  if (buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  if (buffer.length >= 2 && buffer[0] === 0x42 && buffer[1] === 0x4d) {
    return "image/bmp";
  }
  return "application/octet-stream";
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ cid: string }> }
) {
  const { cid } = await context.params;
  if (!cid || !/^[a-zA-Z0-9_-]+$/.test(cid)) {
    return NextResponse.json({ error: "Invalid CID" }, { status: 400 });
  }

  // 1. Check shared local IPFS storage first
  const localPath = path.join(LOCAL_IPFS_DIR, cid);
  try {
    const fileBuffer = await fs.readFile(localPath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": detectContentType(fileBuffer),
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    // Not found in local_ipfs, continue to fallbacks
  }

  // 2. Fallback: Check worker output directory if jobId query param is provided
  const jobId = request.nextUrl.searchParams.get("jobId");
  const kind = request.nextUrl.searchParams.get("kind") === "input" ? "input.png" : "output.png";
  if (jobId && /^\d+$/.test(jobId)) {
    const workerFilePath = path.join(WORKER_WORK_DIR, `job_${jobId}`, kind);
    try {
      const fileBuffer = await fs.readFile(workerFilePath);
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          "Content-Type": detectContentType(fileBuffer),
          "Cache-Control": "no-cache",
        },
      });
    } catch {
      // Not found in worker/work
    }
  }

  // 3. Final fallback: Redirect to public Pinata gateway (for real pinned CIDs)
  return NextResponse.redirect(`https://gateway.pinata.cloud/ipfs/${cid}`);
}

