"""
PDF Service - Core PDF processing logic using PyMuPDF
"""

import fitz  # PyMuPDF
import os
import base64
from io import BytesIO
from PIL import Image
from typing import List, Dict, Any


class PDFService:
    def __init__(self):
        self.thumbnail_dpi = 72
        self.page_render_dpi = 150

    def get_pdf_info(self, pdf_path: str) -> Dict[str, Any]:
        """Get information about a PDF file"""
        doc = fitz.open(pdf_path)
        pages = []

        for i, page in enumerate(doc):
            rect = page.rect
            pages.append({
                "pageNumber": i,
                "width": rect.width,
                "height": rect.height
            })

        info = {
            "pageCount": len(doc),
            "pages": pages
        }

        doc.close()
        return info

    def generate_thumbnails(self, pdf_path: str, output_dir: str) -> List[str]:
        """Generate thumbnail images for all pages"""
        doc = fitz.open(pdf_path)
        thumbnails = []

        for i, page in enumerate(doc):
            # Render page to pixmap
            mat = fitz.Matrix(self.thumbnail_dpi / 72, self.thumbnail_dpi / 72)
            pix = page.get_pixmap(matrix=mat)

            # Save thumbnail
            thumbnail_name = f"thumb_{i}.png"
            thumbnail_path = os.path.join(output_dir, thumbnail_name)
            pix.save(thumbnail_path)
            thumbnails.append(thumbnail_name)

        doc.close()
        return thumbnails

    def render_page_image(
        self,
        pdf_path: str,
        page_num: int,
        output_dir: str,
        dpi: int = 150
    ) -> str:
        """Render a specific page as a high-quality image"""
        doc = fitz.open(pdf_path)

        if page_num < 0 or page_num >= len(doc):
            doc.close()
            raise ValueError(f"Invalid page number: {page_num}")

        page = doc[page_num]
        mat = fitz.Matrix(dpi / 72, dpi / 72)
        pix = page.get_pixmap(matrix=mat)

        image_name = f"page_{page_num}_{dpi}.png"
        image_path = os.path.join(output_dir, image_name)
        pix.save(image_path)

        doc.close()
        return image_path

    def merge_pdfs(
        self,
        base_path: str,
        merge_path: str,
        output_dir: str,
        insert_after_page: int = -1
    ) -> str:
        """Merge two PDFs together"""
        base_doc = fitz.open(base_path)
        merge_doc = fitz.open(merge_path)

        if insert_after_page == -1 or insert_after_page >= len(base_doc):
            # Append at end
            base_doc.insert_pdf(merge_doc)
        else:
            # Insert after specific page
            base_doc.insert_pdf(
                merge_doc,
                start_at=insert_after_page + 1
            )

        output_path = os.path.join(output_dir, "merged.pdf")
        base_doc.save(output_path)

        base_doc.close()
        merge_doc.close()

        return output_path

    def process_pdf(
        self,
        input_path: str,
        output_path: str,
        page_order: List[int],
        deleted_pages: List[int],
        text_annotations: List[Any],
        highlight_annotations: List[Any],
        signature_annotations: List[Any]
    ):
        """Process PDF with all edits and annotations"""
        doc = fitz.open(input_path)

        # Create page mapping (accounting for deletions and reordering)
        # Filter out deleted pages from the order
        final_page_order = [p for p in page_order if p not in deleted_pages]

        # Create a new document with reordered pages
        new_doc = fitz.open()

        for new_idx, old_idx in enumerate(final_page_order):
            new_doc.insert_pdf(doc, from_page=old_idx, to_page=old_idx)

        # Create mapping from original page index to new page index
        page_mapping = {old_idx: new_idx for new_idx, old_idx in enumerate(final_page_order)}

        # Apply annotations to new document
        for annot in highlight_annotations:
            original_page = annot.page
            if original_page in page_mapping:
                new_page_idx = page_mapping[original_page]
                self._add_highlight(
                    new_doc[new_page_idx],
                    annot.x,
                    annot.y,
                    annot.width,
                    annot.height,
                    annot.color,
                    annot.opacity
                )

        for annot in text_annotations:
            original_page = annot.page
            if original_page in page_mapping:
                new_page_idx = page_mapping[original_page]
                self._add_text(
                    new_doc[new_page_idx],
                    annot.x,
                    annot.y,
                    annot.text,
                    annot.fontSize,
                    annot.fontColor
                )

        for annot in signature_annotations:
            original_page = annot.page
            if original_page in page_mapping:
                new_page_idx = page_mapping[original_page]
                self._add_signature(
                    new_doc[new_page_idx],
                    annot.x,
                    annot.y,
                    annot.width,
                    annot.height,
                    annot.imageData
                )

        new_doc.save(output_path)
        new_doc.close()
        doc.close()

    def _add_highlight(
        self,
        page: fitz.Page,
        x: float,
        y: float,
        width: float,
        height: float,
        color: str,
        opacity: float
    ):
        """Add a highlight rectangle to a page"""
        # Convert hex color to RGB tuple
        color_rgb = self._hex_to_rgb(color)

        # Create rectangle
        rect = fitz.Rect(x, y, x + width, y + height)

        # Draw filled rectangle with transparency
        shape = page.new_shape()
        shape.draw_rect(rect)
        shape.finish(
            color=None,
            fill=color_rgb,
            fill_opacity=opacity
        )
        shape.commit()

    def _add_text(
        self,
        page: fitz.Page,
        x: float,
        y: float,
        text: str,
        font_size: int,
        font_color: str
    ):
        """Add text to a page"""
        color_rgb = self._hex_to_rgb(font_color)

        # Insert text at position
        # Note: y coordinate in PDF is from bottom, but we're using top-left
        page.insert_text(
            (x, y + font_size),  # Adjust for baseline
            text,
            fontsize=font_size,
            color=color_rgb,
            fontname="helv"  # Helvetica
        )

    def _add_signature(
        self,
        page: fitz.Page,
        x: float,
        y: float,
        width: float,
        height: float,
        image_data: str
    ):
        """Add a signature image to a page"""
        # Decode base64 image
        if "," in image_data:
            image_data = image_data.split(",")[1]

        image_bytes = base64.b64decode(image_data)

        # Create PIL image to get proper format
        img = Image.open(BytesIO(image_bytes))

        # Convert to PNG if needed
        png_buffer = BytesIO()
        img.save(png_buffer, format="PNG")
        png_bytes = png_buffer.getvalue()

        # Create rectangle for placement
        rect = fitz.Rect(x, y, x + width, y + height)

        # Insert image
        page.insert_image(rect, stream=png_bytes)

    def _hex_to_rgb(self, hex_color: str) -> tuple:
        """Convert hex color to RGB tuple (0-1 range)"""
        hex_color = hex_color.lstrip('#')
        r = int(hex_color[0:2], 16) / 255
        g = int(hex_color[2:4], 16) / 255
        b = int(hex_color[4:6], 16) / 255
        return (r, g, b)
