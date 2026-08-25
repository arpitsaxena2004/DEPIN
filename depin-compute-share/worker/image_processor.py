"""
Image Processor – Grayscale conversion and edge detection for DePIN compute tasks.
Uses OpenCV for Canny edge detection with PIL fallback.
"""

import os
import logging

logger = logging.getLogger(__name__)


def process_image(input_path: str, output_path: str) -> str:
    """
    Load an image, convert to grayscale, and apply Canny edge detection.

    Attempts OpenCV first for high-quality results, falls back to PIL-based
    Sobel-like filtering if OpenCV is unavailable.

    Args:
        input_path: Path to the input image file.
        output_path: Path to save the processed output image.

    Returns:
        The output file path on success.

    Raises:
        FileNotFoundError: If the input image does not exist.
        RuntimeError: If both OpenCV and PIL processing fail.
    """
    if not os.path.exists(input_path):
        raise FileNotFoundError(f"Input image not found: {input_path}")

    os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)

    # Try OpenCV path first
    try:
        return _process_with_opencv(input_path, output_path)
    except ImportError:
        logger.warning("OpenCV not available, falling back to PIL")
    except Exception as e:
        logger.warning(f"OpenCV processing failed: {e}, falling back to PIL")

    # Fallback to PIL
    try:
        return _process_with_pil(input_path, output_path)
    except ImportError:
        raise RuntimeError("Neither OpenCV nor PIL is available for image processing")
    except Exception as e:
        raise RuntimeError(f"Image processing failed: {e}")


def _process_with_opencv(input_path: str, output_path: str) -> str:
    """Process image using OpenCV Canny edge detection."""
    import cv2

    logger.info(f"Processing with OpenCV: {input_path}")

    # Read image
    img = cv2.imread(input_path)
    if img is None:
        raise RuntimeError(f"OpenCV could not read image: {input_path}")

    # Convert to grayscale
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # Apply Gaussian blur to reduce noise
    blurred = cv2.GaussianBlur(gray, (5, 5), 1.4)

    # Canny edge detection
    edges = cv2.Canny(blurred, threshold1=50, threshold2=150)

    # Save result
    cv2.imwrite(output_path, edges)

    input_size = os.path.getsize(input_path)
    output_size = os.path.getsize(output_path)
    logger.info(
        f"Edge detection complete: {input_path} ({input_size}B) → "
        f"{output_path} ({output_size}B)"
    )
    return output_path


def _process_with_pil(input_path: str, output_path: str) -> str:
    """Fallback: Process image using PIL with FIND_EDGES kernel."""
    from PIL import Image, ImageFilter

    logger.info(f"Processing with PIL: {input_path}")

    img = Image.open(input_path)

    # Convert to grayscale
    gray = img.convert("L")

    # Apply edge detection filter
    edges = gray.filter(ImageFilter.FIND_EDGES)

    # Enhance contrast
    edges = edges.point(lambda p: 255 if p > 30 else 0)

    # Save result
    edges.save(output_path)

    input_size = os.path.getsize(input_path)
    output_size = os.path.getsize(output_path)
    logger.info(
        f"Edge detection complete (PIL): {input_path} ({input_size}B) → "
        f"{output_path} ({output_size}B)"
    )
    return output_path
