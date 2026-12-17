import asyncio
import mimetypes
import os
import subprocess
import tempfile
import time
import uuid
import zipfile
from pathlib import Path

from fastapi import APIRouter, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from markitdown import MarkItDown

BASE_PATH = os.environ.get("BASE_PATH", "/tools/bhasma").rstrip("/")
PORT = int(os.environ.get("PORT", "8090"))
MAX_FILE_MB = int(os.environ.get("MAX_FILE_MB", "50"))
MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024

STATIC_DIR = Path(__file__).parent / "static"

app = FastAPI(title="Bhasmasura Yantra", docs_url=None, redoc_url=None)
router = APIRouter()

_md_converter = MarkItDown()

IMAGE_EXTS = {"png", "jpg", "jpeg", "webp", "bmp", "tiff", "tif", "gif"}
DOC_EXTS = {"docx", "doc", "odt", "rtf", "html", "htm", "txt"}
SHEET_EXTS = {"xlsx", "xls", "ods", "csv"}
SLIDE_EXTS = {"pptx", "ppt", "odp"}

CONVERSION_TARGETS: dict[str, list[str]] = {
    "pdf": ["docx", "png", "jpg", "txt", "html", "md"],
    "md": ["pdf", "docx", "html", "txt"],
    **{ext: ["pdf", "docx", "odt", "rtf", "html", "txt", "md"] for ext in DOC_EXTS},
    **{ext: ["pdf", "xlsx", "ods", "csv", "html", "md"] for ext in SHEET_EXTS},
    **{ext: ["pdf", "pptx", "odp", "html", "md"] for ext in SLIDE_EXTS},
    **{ext: ["pdf", "png", "jpg", "webp"] for ext in IMAGE_EXTS},
}

TOOLS_REGISTRY = [
    {
        "id": "markitdown",
        "name": "MarkItDown",
        "description": "Convert PDF, DOCX, PPTX, XLSX, HTML, CSV, JSON, ZIP to Markdown.",
        "status": "active",
    },
    {
        "id": "converter",
        "name": "File Converter",
        "description": "Convert PDF to/from Office, Images, Markdown, HTML, CSV, and more.",
        "status": "active",
    },
]


@router.get("/")
async def index():
    return FileResponse(STATIC_DIR / "index.html", headers={"Cache-Control": "no-cache"})


@router.get("/api/health")
async def health():
    return {
        "status": "ok",
        "yantra": "bhasmasura_yantra",
        "base_path": BASE_PATH,
        "max_file_mb": MAX_FILE_MB,
    }


@router.get("/api/tools")
async def list_tools():
    return {"tools": TOOLS_REGISTRY}


@router.get("/api/convert/formats")
async def list_formats():
    return {"targets": CONVERSION_TARGETS}


def _convert_markitdown_sync(file_path: str) -> tuple[str, str | None]:
    result = _md_converter.convert(file_path)
    text = getattr(result, "text_content", None) or getattr(result, "markdown", None) or str(result)
    title = getattr(result, "title", None)
    return text, title


def _run_soffice(src: Path, target_fmt: str, out_dir: Path) -> Path:
    profile_dir = out_dir / f"lo_{uuid.uuid4().hex}"
    cmd = [
        "soffice",
        "--headless",
        f"-env:UserInstallation=file://{profile_dir}",
        "--convert-to",
        target_fmt,
        "--outdir",
        str(out_dir),
        str(src),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr.strip() or proc.stdout.strip() or "LibreOffice conversion failed")
    candidates = [p for p in out_dir.iterdir() if p.is_file() and p.stem == src.stem and p != src]
    if not candidates:
        raise RuntimeError("LibreOffice produced no output file")
    return candidates[0]


def _convert_image(src: Path, target_fmt: str, out_dir: Path) -> Path:
    from PIL import Image

    out_path = out_dir / f"{src.stem}.{target_fmt}"
    with Image.open(src) as img:
        if target_fmt in {"jpg", "jpeg", "pdf"} and img.mode in {"RGBA", "LA", "P"}:
            img = img.convert("RGB")
        pil_fmt = "JPEG" if target_fmt in {"jpg", "jpeg"} else target_fmt.upper()
        img.save(out_path, format=pil_fmt)
    return out_path


def _convert_pdf_to_images(src: Path, target_fmt: str, out_dir: Path) -> Path:
    import fitz

    doc = fitz.open(src)
    if len(doc) == 0:
        raise RuntimeError("PDF has 0 pages")
    if len(doc) == 1:
        pix = doc[0].get_pixmap(dpi=200)
        out_path = out_dir / f"{src.stem}.{target_fmt}"
        pix.save(str(out_path))
        return out_path

    zip_path = out_dir / f"{src.stem}_pages.zip"
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for idx, page in enumerate(doc, start=1):
            pix = page.get_pixmap(dpi=200)
            img_path = out_dir / f"page_{idx:03d}.{target_fmt}"
            pix.save(str(img_path))
            zf.write(img_path, arcname=img_path.name)
    return zip_path


def _convert_pdf_to_docx(src: Path, out_dir: Path) -> Path:
    from pdf2docx import Converter

    out_path = out_dir / f"{src.stem}.docx"
    cv = Converter(str(src))
    try:
        cv.convert(str(out_path))
    finally:
        cv.close()
    return out_path


def _convert_pdf_to_text(src: Path, target_fmt: str, out_dir: Path) -> Path:
    import fitz

    doc = fitz.open(src)
    mode = "html" if target_fmt == "html" else "text"
    chunks = [page.get_text(mode) for page in doc]
    out_path = out_dir / f"{src.stem}.{target_fmt}"
    out_path.write_text("\n\n".join(chunks), encoding="utf-8")
    return out_path


def _convert_universal_sync(src: Path, orig_stem: str, target_fmt: str, out_dir: Path) -> tuple[bytes, str]:
    src_ext = src.suffix.lstrip(".").lower()

    if target_fmt == "md":
        text, _ = _convert_markitdown_sync(str(src))
        return text.encode("utf-8"), f"{orig_stem}.md"

    if src_ext in IMAGE_EXTS and target_fmt in {"pdf", "png", "jpg", "jpeg", "webp"}:
        out = _convert_image(src, target_fmt, out_dir)
    elif src_ext == "pdf":
        if target_fmt in {"png", "jpg"}:
            out = _convert_pdf_to_images(src, target_fmt, out_dir)
        elif target_fmt == "docx":
            out = _convert_pdf_to_docx(src, out_dir)
        elif target_fmt in {"txt", "html"}:
            out = _convert_pdf_to_text(src, target_fmt, out_dir)
        else:
            raise RuntimeError(f"Unsupported PDF target: {target_fmt}")
    elif src_ext == "md":
        if target_fmt in {"html", "docx"}:
            out = out_dir / f"{src.stem}.{target_fmt}"
            proc = subprocess.run(["pandoc", str(src), "-o", str(out)], capture_output=True, text=True, timeout=60)
            if proc.returncode != 0:
                raise RuntimeError(proc.stderr.strip() or "Pandoc conversion failed")
        elif target_fmt == "pdf":
            html_tmp = out_dir / f"{src.stem}.html"
            proc = subprocess.run(
                ["pandoc", str(src), "-s", "-o", str(html_tmp)],
                capture_output=True,
                text=True,
                timeout=60,
            )
            if proc.returncode != 0:
                raise RuntimeError(proc.stderr.strip() or "Pandoc HTML step failed")
            out = _run_soffice(html_tmp, "pdf", out_dir)
        elif target_fmt == "txt":
            out = src
        else:
            raise RuntimeError(f"Unsupported Markdown target: {target_fmt}")
    else:
        out = _run_soffice(src, target_fmt, out_dir)

    out_name = f"{orig_stem}{out.suffix}" if out.suffix != ".zip" else f"{orig_stem}_pages.zip"
    return out.read_bytes(), out_name


@router.post("/api/markitdown/convert")
async def convert_to_markdown(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided in upload.")

    content = await file.read()
    size_bytes = len(content)
    if size_bytes == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty (0 bytes).")
    if size_bytes > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds {MAX_FILE_MB} MB limit ({size_bytes / (1024 * 1024):.1f} MB).",
        )

    suffix = Path(file.filename).suffix or ""
    start = time.perf_counter()

    try:
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp_path = Path(tmpdir) / f"offering{suffix}"
            tmp_path.write_bytes(content)
            markdown_text, title = await asyncio.to_thread(_convert_markitdown_sync, str(tmp_path))
    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Failed to convert '{file.filename}': {exc}",
        ) from exc

    elapsed_ms = round((time.perf_counter() - start) * 1000)

    return JSONResponse(
        {
            "filename": file.filename,
            "title": title,
            "markdown": markdown_text,
            "elapsed_ms": elapsed_ms,
            "bytes_in": size_bytes,
            "chars_out": len(markdown_text),
            "lines_out": len(markdown_text.splitlines()),
        }
    )


@router.post("/api/convert")
async def convert_universal(file: UploadFile = File(...), target_format: str = Form(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided.")

    target_fmt = target_format.strip().lower().lstrip(".")
    orig_path = Path(file.filename)
    src_ext = orig_path.suffix.lstrip(".").lower()

    allowed = CONVERSION_TARGETS.get(src_ext)
    if not allowed:
        raise HTTPException(status_code=400, detail=f"Unsupported source format: .{src_ext or '?'}")
    if target_fmt not in allowed or target_fmt == src_ext:
        raise HTTPException(status_code=400, detail=f"Cannot convert .{src_ext} to .{target_fmt}")

    content = await file.read()
    size_bytes = len(content)
    if size_bytes == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if size_bytes > MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail=f"File exceeds {MAX_FILE_MB} MB limit.")

    start = time.perf_counter()
    try:
        with tempfile.TemporaryDirectory() as tmpdir:
            tmp = Path(tmpdir)
            src = tmp / f"input.{src_ext}"
            src.write_bytes(content)
            out_bytes, out_name = await asyncio.to_thread(
                _convert_universal_sync, src, orig_path.stem or "converted", target_fmt, tmp
            )
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Conversion failed: {exc}") from exc

    elapsed_ms = round((time.perf_counter() - start) * 1000)
    media_type = mimetypes.guess_type(out_name)[0] or "application/octet-stream"

    return Response(
        content=out_bytes,
        media_type=media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{out_name}"',
            "X-Output-Filename": out_name,
            "X-Elapsed-Ms": str(elapsed_ms),
            "Access-Control-Expose-Headers": "Content-Disposition, X-Output-Filename, X-Elapsed-Ms",
        },
    )


app.include_router(router)
if BASE_PATH:
    app.include_router(router, prefix=BASE_PATH)

ASSETS_DIR = STATIC_DIR / "assets"
if ASSETS_DIR.exists():
    app.mount("/assets", StaticFiles(directory=ASSETS_DIR), name="root-assets")
    if BASE_PATH:
        app.mount(f"{BASE_PATH}/assets", StaticFiles(directory=ASSETS_DIR), name="base-assets")


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app", host="0.0.0.0", port=PORT, reload=False)
