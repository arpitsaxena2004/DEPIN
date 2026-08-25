/**
 * Pinata IPFS upload – client-side helper that proxies through
 * the Next.js API route to keep the JWT secret server-side.
 */

export async function uploadToPinata(file: File): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/pinata", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Upload failed: ${err}`);
  }

  const data = await response.json();
  return data.cid;
}
