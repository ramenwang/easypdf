"""
PDF Router - Handles all PDF-related API endpoints
"""

from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import List, Optional
import os
import uuid
import shutil
from services.pdf_service import PDFService

router = APIRouter()
pdf_service = PDFService()

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")


class TextAnnotation(BaseModel):
    page: int
    x: float
    y: float
    text: str
    fontSize: int = 16
    fontColor: str = "#000000"
    width: Optional[float] = None
    height: Optional[float] = None


class HighlightAnnotation(BaseModel):
    page: int
    x: float
    y: float
    width: float
    height: float
    color: str = "#FFFF00"
    opacity: float = 0.4


class SignatureAnnotation(BaseModel):
    page: int
    x: float
    y: float
    width: float
    height: float
    imageData: str  # Base64 encoded image


class ProcessRequest(BaseModel):
    sessionId: str
    pageOrder: List[int]  # New order of pages (0-indexed)
    deletedPages: List[int] = []  # Pages to delete (0-indexed)
    textAnnotations: List[TextAnnotation] = []
    highlightAnnotations: List[HighlightAnnotation] = []
    signatureAnnotations: List[SignatureAnnotation] = []


class MergeRequest(BaseModel):
    sessionId: str
    insertAfterPage: int = -1  # -1 means append at end


@router.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    """Upload a PDF file and return session info"""
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    # Generate unique session ID
    session_id = str(uuid.uuid4())
    session_dir = os.path.join(UPLOAD_DIR, session_id)
    os.makedirs(session_dir, exist_ok=True)

    # Save uploaded file
    file_path = os.path.join(session_dir, "original.pdf")
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Get PDF info
    pdf_info = pdf_service.get_pdf_info(file_path)

    # Generate page thumbnails
    thumbnails = pdf_service.generate_thumbnails(file_path, session_dir)

    return {
        "sessionId": session_id,
        "filename": file.filename,
        "pageCount": pdf_info["pageCount"],
        "pages": pdf_info["pages"],
        "thumbnails": [f"/uploads/{session_id}/{t}" for t in thumbnails]
    }


@router.post("/merge")
async def merge_pdf(
    file: UploadFile = File(...),
    session_id: str = None,
    insert_after_page: int = -1
):
    """Merge another PDF into the current session"""
    if not file.filename.lower().endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    session_dir = os.path.join(UPLOAD_DIR, session_id)
    if not os.path.exists(session_dir):
        raise HTTPException(status_code=404, detail="Session not found")

    # Save the file to merge
    merge_file_path = os.path.join(session_dir, f"merge_{uuid.uuid4()}.pdf")
    with open(merge_file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Get current PDF path
    original_path = os.path.join(session_dir, "original.pdf")

    # Merge PDFs
    merged_path = pdf_service.merge_pdfs(
        original_path,
        merge_file_path,
        session_dir,
        insert_after_page
    )

    # Replace original with merged
    os.replace(merged_path, original_path)
    os.remove(merge_file_path)

    # Regenerate thumbnails
    pdf_info = pdf_service.get_pdf_info(original_path)
    thumbnails = pdf_service.generate_thumbnails(original_path, session_dir)

    return {
        "sessionId": session_id,
        "pageCount": pdf_info["pageCount"],
        "pages": pdf_info["pages"],
        "thumbnails": [f"/uploads/{session_id}/{t}" for t in thumbnails]
    }


@router.post("/process")
async def process_pdf(request: ProcessRequest):
    """Process PDF with all annotations and page operations"""
    session_dir = os.path.join(UPLOAD_DIR, request.sessionId)
    if not os.path.exists(session_dir):
        raise HTTPException(status_code=404, detail="Session not found")

    original_path = os.path.join(session_dir, "original.pdf")
    output_path = os.path.join(session_dir, "output.pdf")

    # Process the PDF
    pdf_service.process_pdf(
        input_path=original_path,
        output_path=output_path,
        page_order=request.pageOrder,
        deleted_pages=request.deletedPages,
        text_annotations=request.textAnnotations,
        highlight_annotations=request.highlightAnnotations,
        signature_annotations=request.signatureAnnotations
    )

    return {
        "sessionId": request.sessionId,
        "downloadUrl": f"/api/pdf/download/{request.sessionId}"
    }


@router.get("/download/{session_id}")
async def download_pdf(session_id: str):
    """Download the processed PDF"""
    session_dir = os.path.join(UPLOAD_DIR, session_id)
    output_path = os.path.join(session_dir, "output.pdf")

    if not os.path.exists(output_path):
        raise HTTPException(status_code=404, detail="Processed PDF not found")

    return FileResponse(
        output_path,
        media_type="application/pdf",
        filename="edited.pdf"
    )


@router.get("/page/{session_id}/{page_num}")
async def get_page_image(session_id: str, page_num: int, dpi: int = 150):
    """Get a specific page rendered as an image for the editor"""
    session_dir = os.path.join(UPLOAD_DIR, session_id)
    original_path = os.path.join(session_dir, "original.pdf")

    if not os.path.exists(original_path):
        raise HTTPException(status_code=404, detail="Session not found")

    image_path = pdf_service.render_page_image(
        original_path,
        page_num,
        session_dir,
        dpi
    )

    return FileResponse(image_path, media_type="image/png")


@router.delete("/session/{session_id}")
async def cleanup_session(session_id: str):
    """Clean up a session and its files"""
    session_dir = os.path.join(UPLOAD_DIR, session_id)
    if os.path.exists(session_dir):
        shutil.rmtree(session_dir)
    return {"message": "Session cleaned up"}
