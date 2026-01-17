# EasyPDF - PDF Editing Web Application

A full-stack PDF editing application built with React, FastAPI, and Fabric.js.

## Features

- **PDF Upload & Viewing**: Upload and render PDFs in the browser
- **Page Management**:
  - Drag-and-drop page reordering
  - Delete/restore pages
  - Merge multiple PDFs
- **Content Editing**:
  - Add text annotations anywhere on pages
  - Draw highlight rectangles
  - Create and place digital signatures
- **Export**: Save all edits to a new PDF file

## Tech Stack

- **Frontend**: React.js (Vite), Tailwind CSS, Zustand, Fabric.js, React DnD
- **Backend**: Python FastAPI, PyMuPDF (fitz)

## Project Structure

```
easypdf/
├── backend/
│   ├── main.py              # FastAPI application entry
│   ├── requirements.txt     # Python dependencies
│   ├── routers/
│   │   └── pdf.py          # PDF API endpoints
│   ├── services/
│   │   └── pdf_service.py  # PDF processing logic
│   └── uploads/            # Temporary file storage
│
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── store/
        │   └── pdfStore.js      # Zustand state management
        ├── components/
        │   ├── FileUpload.jsx   # PDF upload component
        │   ├── Toolbar.jsx      # Edit tools toolbar
        │   ├── PDFViewer.jsx    # Main PDF display
        │   ├── EditorCanvas.jsx # Fabric.js annotation layer
        │   ├── PageThumbnails.jsx # Sidebar with draggable pages
        │   └── SignaturePad.jsx # Signature drawing modal
        └── services/
            └── api.js           # API client
```

## Setup Instructions

### Backend Setup

1. Navigate to backend directory:
   ```bash
   cd backend
   ```

2. Create and activate virtual environment:
   ```bash
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # macOS/Linux
   source venv/bin/activate
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Run the server:
   ```bash
   python main.py
   ```

   Or with uvicorn:
   ```bash
   uvicorn main:app --reload --port 8000
   ```

The API will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start development server:
   ```bash
   npm run dev
   ```

The frontend will be available at `http://localhost:5173`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/pdf/upload` | Upload a PDF file |
| POST | `/api/pdf/merge` | Merge another PDF |
| POST | `/api/pdf/process` | Process PDF with all edits |
| GET | `/api/pdf/download/{session_id}` | Download processed PDF |
| GET | `/api/pdf/page/{session_id}/{page_num}` | Get page as image |
| DELETE | `/api/pdf/session/{session_id}` | Cleanup session |

## How It Works

### Architecture Overview

1. **Upload Flow**:
   - User uploads PDF → Backend saves file and generates thumbnails
   - Frontend receives session ID and page metadata

2. **Editing Flow**:
   - PDF pages rendered as images (server-side via PyMuPDF)
   - Fabric.js canvas overlays each page for annotations
   - All edits stored in Zustand store (client-side)

3. **Save Flow**:
   - Frontend sends edit commands (page order, deletions, annotations)
   - Backend processes using PyMuPDF: reorders pages, burns in annotations
   - User downloads the final PDF

### Annotation Coordinate System

Coordinates are stored relative to the PDF page dimensions (in points):
- Origin (0,0) is at top-left
- Annotations include: x, y, width, height, and type-specific data

### Text Annotations
```json
{
  "page": 0,
  "x": 100,
  "y": 150,
  "text": "Hello World",
  "fontSize": 16,
  "fontColor": "#000000"
}
```

### Highlight Annotations
```json
{
  "page": 0,
  "x": 50,
  "y": 100,
  "width": 200,
  "height": 20,
  "color": "#FFFF00",
  "opacity": 0.4
}
```

### Signature Annotations
```json
{
  "page": 0,
  "x": 100,
  "y": 500,
  "width": 200,
  "height": 80,
  "imageData": "data:image/png;base64,..."
}
```

## Usage Guide

1. **Upload a PDF**: Drag and drop or click to select a file
2. **Navigate Pages**: Use sidebar thumbnails or arrow buttons
3. **Reorder Pages**: Drag thumbnails in the sidebar
4. **Delete Pages**: Click the trash icon on thumbnails
5. **Add Text**: Select "Add Text" tool, click on page
6. **Highlight**: Select "Highlight" tool, draw rectangle on page
7. **Add Signature**: Click "Signature", draw in the pad, place on page
8. **Merge PDFs**: Click "Merge PDF" to append another file
9. **Save**: Click "Save & Download" to get the final PDF

## Development Notes

- The overlay approach (Fabric.js canvas over PDF image) provides smooth editing UX
- PyMuPDF handles final PDF generation for accurate output
- Temporary files are stored in `backend/uploads/{session_id}/`
- Session cleanup available via API or automatic (implement cron if needed)

## License

MIT
