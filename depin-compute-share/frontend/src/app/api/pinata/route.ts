import { NextRequest, NextResponse } from "next/server";

const PINATA_JWT = process.env.PINATA_JWT || "";
const IS_MOCK_PINATA = !PINATA_JWT || PINATA_JWT === "your_pinata_jwt_here" || PINATA_JWT.includes("your_pinata_jwt");

export async function POST(request: NextRequest) {
  try {
    if (IS_MOCK_PINATA) {
      // In demo mode without Pinata, generate a mock CID
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ error: "No file provided" }, { status: 400 });
      }
      // Generate a deterministic mock CID from file name + size
      const mockHash = Array.from(
        new TextEncoder().encode(file.name + file.size)
      )
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
        .slice(0, 44);
      const mockCid = `Qm${mockHash}`;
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
