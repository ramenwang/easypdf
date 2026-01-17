import { create } from 'zustand'

const usePdfStore = create((set, get) => ({
  // Session state
  sessionId: null,
  filename: null,
  isLoading: false,
  error: null,

  // PDF pages
  pages: [],
  pageOrder: [],
  deletedPages: [],
  currentPage: 0,
  thumbnails: [],

  // Editing mode
  editMode: 'select', // 'select', 'text', 'highlight', 'signature'

  // Annotations (stored per page)
  annotations: {}, // { pageIndex: { texts: [], highlights: [], signatures: [] } }

  // UI State
  showSignaturePad: false,
  isSaving: false,

  // Actions
  setSessionId: (sessionId) => set({ sessionId }),
  setFilename: (filename) => set({ filename }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  // Initialize PDF data
  initializePdf: (data) => {
    const pageOrder = data.pages.map((_, index) => index);
    set({
      sessionId: data.sessionId,
      filename: data.filename,
      pages: data.pages,
      pageOrder,
      deletedPages: [],
      thumbnails: data.thumbnails,
      currentPage: 0,
      annotations: {},
      error: null
    });
  },

  // Update after merge
  updateAfterMerge: (data) => {
    const newPageOrder = data.pages.map((_, index) => index);
    set({
      pages: data.pages,
      pageOrder: newPageOrder,
      thumbnails: data.thumbnails,
      deletedPages: []
    });
  },

  // Page navigation
  setCurrentPage: (pageIndex) => set({ currentPage: pageIndex }),

  // Page management
  reorderPages: (newOrder) => set({ pageOrder: newOrder }),

  deletePage: (pageIndex) => {
    const { deletedPages, pageOrder, currentPage, pages } = get();
    if (!deletedPages.includes(pageIndex)) {
      const newDeletedPages = [...deletedPages, pageIndex];
      const newPageOrder = pageOrder.filter(p => p !== pageIndex);

      // Adjust current page if needed
      let newCurrentPage = currentPage;
      if (newPageOrder.length === 0) {
        newCurrentPage = 0;
      } else if (!newPageOrder.includes(currentPage)) {
        newCurrentPage = newPageOrder[0];
      }

      set({
        deletedPages: newDeletedPages,
        pageOrder: newPageOrder,
        currentPage: newCurrentPage
      });
    }
  },

  restorePage: (pageIndex) => {
    const { deletedPages, pageOrder, pages } = get();
    const newDeletedPages = deletedPages.filter(p => p !== pageIndex);

    // Find the right position to insert the page back
    let insertIndex = 0;
    for (let i = 0; i < pageOrder.length; i++) {
      if (pageOrder[i] < pageIndex) {
        insertIndex = i + 1;
      }
    }

    const newPageOrder = [...pageOrder];
    newPageOrder.splice(insertIndex, 0, pageIndex);

    set({
      deletedPages: newDeletedPages,
      pageOrder: newPageOrder
    });
  },

  // Edit mode
  setEditMode: (mode) => set({ editMode: mode }),

  // Signature pad
  setShowSignaturePad: (show) => set({ showSignaturePad: show }),

  // Annotations
  addTextAnnotation: (pageIndex, annotation) => {
    const { annotations } = get();
    const pageAnnotations = annotations[pageIndex] || { texts: [], highlights: [], signatures: [] };
    set({
      annotations: {
        ...annotations,
        [pageIndex]: {
          ...pageAnnotations,
          texts: [...pageAnnotations.texts, { ...annotation, id: Date.now() }]
        }
      }
    });
  },

  updateTextAnnotation: (pageIndex, annotationId, updates) => {
    const { annotations } = get();
    const pageAnnotations = annotations[pageIndex];
    if (pageAnnotations) {
      set({
        annotations: {
          ...annotations,
          [pageIndex]: {
            ...pageAnnotations,
            texts: pageAnnotations.texts.map(t =>
              t.id === annotationId ? { ...t, ...updates } : t
            )
          }
        }
      });
    }
  },

  removeTextAnnotation: (pageIndex, annotationId) => {
    const { annotations } = get();
    const pageAnnotations = annotations[pageIndex];
    if (pageAnnotations) {
      set({
        annotations: {
          ...annotations,
          [pageIndex]: {
            ...pageAnnotations,
            texts: pageAnnotations.texts.filter(t => t.id !== annotationId)
          }
        }
      });
    }
  },

  addHighlightAnnotation: (pageIndex, annotation) => {
    const { annotations } = get();
    const pageAnnotations = annotations[pageIndex] || { texts: [], highlights: [], signatures: [] };
    set({
      annotations: {
        ...annotations,
        [pageIndex]: {
          ...pageAnnotations,
          highlights: [...pageAnnotations.highlights, { ...annotation, id: Date.now() }]
        }
      }
    });
  },

  removeHighlightAnnotation: (pageIndex, annotationId) => {
    const { annotations } = get();
    const pageAnnotations = annotations[pageIndex];
    if (pageAnnotations) {
      set({
        annotations: {
          ...annotations,
          [pageIndex]: {
            ...pageAnnotations,
            highlights: pageAnnotations.highlights.filter(h => h.id !== annotationId)
          }
        }
      });
    }
  },

  addSignatureAnnotation: (pageIndex, annotation) => {
    const { annotations } = get();
    const pageAnnotations = annotations[pageIndex] || { texts: [], highlights: [], signatures: [] };
    set({
      annotations: {
        ...annotations,
        [pageIndex]: {
          ...pageAnnotations,
          signatures: [...pageAnnotations.signatures, { ...annotation, id: Date.now() }]
        }
      }
    });
  },

  updateSignatureAnnotation: (pageIndex, annotationId, updates) => {
    const { annotations } = get();
    const pageAnnotations = annotations[pageIndex];
    if (pageAnnotations) {
      set({
        annotations: {
          ...annotations,
          [pageIndex]: {
            ...pageAnnotations,
            signatures: pageAnnotations.signatures.map(s =>
              s.id === annotationId ? { ...s, ...updates } : s
            )
          }
        }
      });
    }
  },

  removeSignatureAnnotation: (pageIndex, annotationId) => {
    const { annotations } = get();
    const pageAnnotations = annotations[pageIndex];
    if (pageAnnotations) {
      set({
        annotations: {
          ...annotations,
          [pageIndex]: {
            ...pageAnnotations,
            signatures: pageAnnotations.signatures.filter(s => s.id !== annotationId)
          }
        }
      });
    }
  },

  // Saving state
  setSaving: (isSaving) => set({ isSaving }),

  // Reset store
  reset: () => set({
    sessionId: null,
    filename: null,
    isLoading: false,
    error: null,
    pages: [],
    pageOrder: [],
    deletedPages: [],
    currentPage: 0,
    thumbnails: [],
    editMode: 'select',
    annotations: {},
    showSignaturePad: false,
    isSaving: false
  }),

  // Get all annotations in API format
  getAllAnnotations: () => {
    const { annotations, pageOrder, deletedPages } = get();
    const textAnnotations = [];
    const highlightAnnotations = [];
    const signatureAnnotations = [];

    Object.entries(annotations).forEach(([pageIndex, pageAnnots]) => {
      const pageNum = parseInt(pageIndex);

      // Skip deleted pages
      if (deletedPages.includes(pageNum)) return;

      pageAnnots.texts.forEach(t => {
        textAnnotations.push({
          page: pageNum,
          x: t.x,
          y: t.y,
          text: t.text,
          fontSize: t.fontSize || 16,
          fontColor: t.fontColor || '#000000',
          width: t.width,
          height: t.height
        });
      });

      pageAnnots.highlights.forEach(h => {
        highlightAnnotations.push({
          page: pageNum,
          x: h.x,
          y: h.y,
          width: h.width,
          height: h.height,
          color: h.color || '#FFFF00',
          opacity: h.opacity || 0.4
        });
      });

      pageAnnots.signatures.forEach(s => {
        signatureAnnotations.push({
          page: pageNum,
          x: s.x,
          y: s.y,
          width: s.width,
          height: s.height,
          imageData: s.imageData
        });
      });
    });

    return { textAnnotations, highlightAnnotations, signatureAnnotations };
  }
}));

export default usePdfStore;
