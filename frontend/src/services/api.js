import axios from 'axios';

const API_BASE = '/api/pdf';

export const pdfApi = {
  // Upload a PDF file
  async uploadPdf(file) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await axios.post(`${API_BASE}/upload`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Merge another PDF
  async mergePdf(sessionId, file, insertAfterPage = -1) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await axios.post(
      `${API_BASE}/merge?session_id=${sessionId}&insert_after_page=${insertAfterPage}`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  // Process PDF with all edits
  async processPdf(sessionId, pageOrder, deletedPages, annotations) {
    const response = await axios.post(`${API_BASE}/process`, {
      sessionId,
      pageOrder,
      deletedPages,
      textAnnotations: annotations.textAnnotations,
      highlightAnnotations: annotations.highlightAnnotations,
      signatureAnnotations: annotations.signatureAnnotations,
    });
    return response.data;
  },

  // Get download URL
  getDownloadUrl(sessionId) {
    return `${API_BASE}/download/${sessionId}`;
  },

  // Get page image URL
  getPageImageUrl(sessionId, pageNum, dpi = 150) {
    return `${API_BASE}/page/${sessionId}/${pageNum}?dpi=${dpi}`;
  },

  // Cleanup session
  async cleanupSession(sessionId) {
    const response = await axios.delete(`${API_BASE}/session/${sessionId}`);
    return response.data;
  },
};

export default pdfApi;
