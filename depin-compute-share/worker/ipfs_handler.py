"""
IPFS Handler – Download from IPFS gateways and upload via Pinata API.
Supports a mock mode for offline/local development.
"""

import os
import shutil
import hashlib
import logging
import requests

logger = logging.getLogger(__name__)

# Shared local IPFS cache directory (used in local/offline demo mode)
LOCAL_IPFS_DIR = os.path.abspath(
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "local_ipfs")
)

# Ordered list of public IPFS gateways to try
GATEWAYS = [
    "https://gateway.pinata.cloud/ipfs/",
    "https://cloudflare-ipfs.com/ipfs/",
    "https://ipfs.io/ipfs/",
]


def download_from_ipfs(cid: str, output_path: str, pinata_gateway: str | None = None) -> str:
    """
    Download a file from IPFS by its CID. Tries the configured Pinata gateway
    first, then falls back through public gateways.

    Args:
        cid: IPFS content identifier (CIDv0 or CIDv1).
        output_path: Local path to save the downloaded file.
        pinata_gateway: Optional custom Pinata gateway domain.

    Returns:
        The local file path where the content was saved.

    Raises:
        ConnectionError: If all gateways fail.
    """
    gateways = list(GATEWAYS)
    if pinata_gateway:
        gateways.insert(0, f"https://{pinata_gateway}/ipfs/")

    for gw in gateways:
        url = f"{gw}{cid}"
        logger.info(f"Attempting IPFS download: {url}")
        try:
            resp = requests.get(url, timeout=60, stream=True)
            resp.raise_for_status()
            os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
            with open(output_path, "wb") as f:
                for chunk in resp.iter_content(chunk_size=8192):
                    f.write(chunk)
            logger.info(f"Downloaded {cid} → {output_path} ({os.path.getsize(output_path)} bytes)")
            return output_path
        except Exception as e:
            logger.warning(f"Gateway {gw} failed: {e}")
            continue

    raise ConnectionError(f"All IPFS gateways failed for CID: {cid}")


def upload_to_pinata(file_path: str, pinata_jwt: str, file_name: str | None = None) -> str:
    """
    Upload (pin) a file to IPFS via the Pinata API.

    Args:
        file_path: Path to the local file to pin.
        pinata_jwt: Pinata JWT authentication token.
        file_name: Optional human-readable name for the pin.

    Returns:
        The IPFS CID (hash) of the pinned file.

    Raises:
        RuntimeError: If the Pinata upload request fails.
    """
    url = "https://api.pinata.cloud/pinning/pinFileToIPFS"
    name = file_name or os.path.basename(file_path)

    headers = {
        "Authorization": f"Bearer {pinata_jwt}",
    }

    with open(file_path, "rb") as f:
        files = {
            "file": (name, f),
        }
        metadata = '{"name": "' + name + '"}'
        data = {
            "pinataMetadata": metadata,
        }

        logger.info(f"Uploading {file_path} to Pinata as '{name}'...")
        resp = requests.post(url, headers=headers, files=files, data=data, timeout=120)

    if resp.status_code != 200:
        raise RuntimeError(f"Pinata upload failed ({resp.status_code}): {resp.text}")

    result = resp.json()
    cid = result["IpfsHash"]
    logger.info(f"Pinata upload success → CID: {cid} (size: {result.get('PinSize', 'N/A')} bytes)")
    return cid


# ─── Mock Helpers ────────────────────────────────────────────────────────────


def mock_download(cid: str, output_path: str) -> str:
    """
    Load the real uploaded file from shared local_ipfs cache if available;
    otherwise generate a synthetic 256x256 test image for edge-detection testing.
    """
    local_cached = os.path.join(LOCAL_IPFS_DIR, cid)
    if os.path.isfile(local_cached):
        os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
        shutil.copy2(local_cached, output_path)
        logger.info(f"[LOCAL-IPFS] Loaded real uploaded image for CID {cid} → {output_path}")
        return output_path

    logger.info(f"[MOCK] Generating synthetic test image for CID: {cid}")
    try:
        from PIL import Image
        import numpy as np

        width, height = 256, 256
        # Create a diagonal gradient with shapes for edge detection
        img_array = np.zeros((height, width, 3), dtype=np.uint8)

        # Gradient background
        for y in range(height):
            for x in range(width):
                img_array[y, x] = [(x + y) % 256, (x * 2) % 256, (y * 2) % 256]

        # Draw a white rectangle in the center
        img_array[64:192, 64:192] = [255, 255, 255]
        # Draw a dark circle
        cy, cx, r = 128, 128, 40
        for y in range(height):
            for x in range(width):
                if (x - cx) ** 2 + (y - cy) ** 2 < r ** 2:
                    img_array[y, x] = [30, 30, 30]

        img = Image.fromarray(img_array)
        os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
        img.save(output_path)
        logger.info(f"[MOCK] Saved synthetic image → {output_path}")
        return output_path
    except ImportError:
        # Fallback: write a tiny placeholder file
        os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
        with open(output_path, "wb") as f:
            f.write(b"\x00" * 1024)
        logger.info(f"[MOCK] Saved placeholder file → {output_path}")
        return output_path


def mock_upload(file_path: str) -> str:
    """
    Generate a deterministic IPFS-style CID from the file content hash
    and store the output in shared local_ipfs cache for instant frontend preview.
    """
    with open(file_path, "rb") as f:
        content_hash = hashlib.sha256(f.read()).hexdigest()[:44]
    fake_cid = f"Qm{content_hash}"
    os.makedirs(LOCAL_IPFS_DIR, exist_ok=True)
    shutil.copy2(file_path, os.path.join(LOCAL_IPFS_DIR, fake_cid))
    file_size = os.path.getsize(file_path)
    logger.info(f"[LOCAL-IPFS] Pinned {file_path} → CID: {fake_cid} ({file_size} bytes)")
    return fake_cid
