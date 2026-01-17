import React, { useEffect, useRef, useState, useCallback } from 'react';
import usePdfStore from '../store/pdfStore';
import pdfApi from '../services/api';
import EditorCanvas from './EditorCanvas';

function PDFViewer() {
  const {
    sessionId,
    pages,
    currentPage,
    pageOrder,
    deletedPages
  } = usePdfStore();

  const containerRef = useRef(null);
  const [pageImage, setPageImage] = useState(null);
  const [pageDimensions, setPageDimensions] = useState({ width: 0, height: 0 });
  const [scale, setScale] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  // Load page image when current page changes
  useEffect(() => {
    if (!sessionId || currentPage === undefined || deletedPages.includes(currentPage)) {
      setPageImage(null);
      return;
    }

    setIsLoading(true);
    const imageUrl = pdfApi.getPageImageUrl(sessionId, currentPage, 150);

    const img = new Image();
    img.onload = () => {
      setPageImage(imageUrl);
      setPageDimensions({ width: img.width, height: img.height });
      setIsLoading(false);
    };
    img.onerror = () => {
      setIsLoading(false);
    };
    img.src = imageUrl;
  }, [sessionId, currentPage, deletedPages]);

  // Calculate scale based on container size
  useEffect(() => {
    if (!containerRef.current || !pageDimensions.width) return;

    const updateScale = () => {
      const container = containerRef.current;
      if (!container) return;

      const containerWidth = container.clientWidth - 48; // padding
      const containerHeight = container.clientHeight - 48;

      const scaleX = containerWidth / pageDimensions.width;
      const scaleY = containerHeight / pageDimensions.height;

      setScale(Math.min(scaleX, scaleY, 1));
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [pageDimensions]);

  // Page navigation
  const currentOrderIndex = pageOrder.indexOf(currentPage);
  const canGoPrev = currentOrderIndex > 0;
  const canGoNext = currentOrderIndex < pageOrder.length - 1;

  const handlePrevPage = useCallback(() => {
    if (canGoPrev) {
      usePdfStore.getState().setCurrentPage(pageOrder[currentOrderIndex - 1]);
    }
  }, [canGoPrev, currentOrderIndex, pageOrder]);

  const handleNextPage = useCallback(() => {
    if (canGoNext) {
      usePdfStore.getState().setCurrentPage(pageOrder[currentOrderIndex + 1]);
    }
  }, [canGoNext, currentOrderIndex, pageOrder]);

  if (deletedPages.includes(currentPage)) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-gray-500">
          This page has been deleted. Select another page from the sidebar.
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-full flex flex-col items-center">
      {/* Page navigation */}
      <div className="flex items-center space-x-4 mb-4">
        <button
          onClick={handlePrevPage}
          disabled={!canGoPrev}
          className="p-2 rounded-lg bg-white shadow hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <span className="text-sm text-gray-600">
          Page {currentOrderIndex + 1} of {pageOrder.length}
        </span>

        <button
          onClick={handleNextPage}
          disabled={!canGoNext}
          className="p-2 rounded-lg bg-white shadow hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>

        {/* Zoom controls */}
        <div className="flex items-center space-x-2 ml-4">
          <button
            onClick={() => setScale((s) => Math.max(0.25, s - 0.1))}
            className="p-1 rounded hover:bg-gray-100"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
            </svg>
          </button>
          <span className="text-xs text-gray-500 w-12 text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={() => setScale((s) => Math.min(2, s + 0.1))}
            className="p-1 rounded hover:bg-gray-100"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
      </div>

      {/* PDF Page with Canvas Overlay */}
      <div
        className="relative bg-white shadow-xl"
        style={{
          width: pageDimensions.width * scale,
          height: pageDimensions.height * scale,
        }}
      >
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <svg className="animate-spin h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        ) : pageImage ? (
          <>
            {/* PDF Page Background */}
            <img
              src={pageImage}
              alt={`Page ${currentPage + 1}`}
              className="w-full h-full pointer-events-none select-none"
              draggable={false}
            />

            {/* Editor Canvas Overlay */}
            <EditorCanvas
              pageIndex={currentPage}
              width={pageDimensions.width}
              height={pageDimensions.height}
              scale={scale}
            />
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-gray-400">
            No page selected
          </div>
        )}
      </div>
    </div>
  );
}

export default PDFViewer;
