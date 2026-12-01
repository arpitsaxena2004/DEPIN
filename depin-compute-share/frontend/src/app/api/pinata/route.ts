import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const PINATA_JWT = process.env.PINATA_JWT || "";
const IS_MOCK_PINATA = !PINATA_JWT || PINATA_JWT === "your_pinata_jwt_here" || PINATA_JWT.includes("your_pinata_jwt");
const LOCAL_IPFS_DIR = path.resolve(process.cwd(), "..", "local_ipfs");

export async function POST(request: NextRequest) {
  try {
    if (IS_MOCK_PINATA) {
      // In local/demo mode without Pinata, store file in shared local IPFS cache
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ error: "No file provided" }, { status: 400 });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const contentHash = crypto
        .createHash("sha256")
        .update(buffer)
        .digest("hex")
        .slice(0, 44);
      const mockCid = `Qm${contentHash}`;

      await fs.mkdir(LOCAL_IPFS_DIR, { recursive: true });
      await fs.writeFile(path.join(LOCAL_IPFS_DIR, mockCid), buffer);

      return NextResponse.json({
        cid: mockCid,
        size: file.size,
        mock: true,
      });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Forward to Pinata
    const pinataFormData = new FormData();
    pinataFormData.append("file", file);
    pinataFormData.append(
      "pinataMetadata",
      JSON.stringify({ name: file.name })
    );

    const pinataRes = await fetch(
      "https://api.pinata.cloud/pinning/pinFileToIPFS",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PINATA_JWT}`,
        },
        body: pinataFormData,
      }
    );

    if (!pinataRes.ok) {
      const errText = await pinataRes.text();
      return NextResponse.json(
        { error: `Pinata error: ${errText}` },
        { status: pinataRes.status }
      );
    }

    const pinataData = await pinataRes.json();
    return NextResponse.json({
      cid: pinataData.IpfsHash,
      size: pinataData.PinSize,
      mock: false,
    });
  } catch (error) {
    console.error("Pinata upload error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
