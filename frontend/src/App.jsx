import React, { useCallback } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import usePdfStore from './store/pdfStore';
import FileUpload from './components/FileUpload';
import Toolbar from './components/Toolbar';
import PageThumbnails from './components/PageThumbnails';
import PDFViewer from './components/PDFViewer';
import SignaturePad from './components/SignaturePad';

function App() {
  const {
    sessionId,
    filename,
    isLoading,
    error,
    showSignaturePad,
    setShowSignaturePad,
    addSignatureAnnotation,
    currentPage
  } = usePdfStore();

  const handleSignatureSave = useCallback((imageData) => {
    addSignatureAnnotation(currentPage, {
      x: 100,
      y: 100,
      width: 200,
      height: 80,
      imageData
    });
    setShowSignaturePad(false);
  }, [currentPage, addSignatureAnnotation, setShowSignaturePad]);

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="min-h-screen bg-gray-100 flex flex-col">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-full mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <svg
                className="w-8 h-8 text-primary-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <h1 className="text-xl font-bold text-gray-800">EasyPDF</h1>
            </div>
            {filename && (
              <div className="text-sm text-gray-600">
                Editing: <span className="font-medium">{filename}</span>
              </div>
            )}
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 flex flex-col">
          {!sessionId ? (
            // Upload screen
            <div className="flex-1 flex items-center justify-center p-8">
              <FileUpload />
            </div>
          ) : (
            // Editor screen
            <div className="flex-1 flex flex-col">
              {/* Toolbar */}
              <Toolbar />

              {/* Editor area */}
              <div className="flex-1 flex overflow-hidden">
                {/* Left sidebar - Page thumbnails */}
                <aside className="w-48 bg-gray-50 border-r border-gray-200 overflow-y-auto">
                  <PageThumbnails />
                </aside>

                {/* Main editor */}
                <div className="flex-1 overflow-auto bg-gray-200 p-4">
                  <PDFViewer />
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Loading overlay */}
        {isLoading && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 shadow-xl">
              <div className="flex items-center space-x-3">
                <svg
                  className="animate-spin h-6 w-6 text-primary-600"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                <span className="text-gray-700">Processing...</span>
              </div>
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="fixed bottom-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg shadow-lg z-50">
            <div className="flex items-center">
              <svg
                className="w-5 h-5 mr-2"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Signature pad modal */}
        {showSignaturePad && (
          <SignaturePad
            onSave={handleSignatureSave}
            onClose={() => setShowSignaturePad(false)}
          />
        )}
      </div>
    </DndProvider>
  );
}

export default App;
