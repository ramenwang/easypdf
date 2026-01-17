import React, { useCallback, useRef } from 'react';
import usePdfStore from '../store/pdfStore';
import pdfApi from '../services/api';

function Toolbar() {
  const {
    sessionId,
    editMode,
    setEditMode,
    setShowSignaturePad,
    pageOrder,
    deletedPages,
    getAllAnnotations,
    setLoading,
    setError,
    setSaving,
    isSaving,
    updateAfterMerge,
    reset
  } = usePdfStore();

  const mergeInputRef = useRef(null);

  const tools = [
    { id: 'select', icon: 'cursor', label: 'Select' },
    { id: 'text', icon: 'text', label: 'Add Text' },
    { id: 'highlight', icon: 'highlight', label: 'Highlight' },
    { id: 'signature', icon: 'signature', label: 'Signature' },
  ];

  const handleMergeClick = () => {
    mergeInputRef.current?.click();
  };

  const handleMergeFile = useCallback(async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF file');
      return;
    }

    setLoading(true);
    try {
      const result = await pdfApi.mergePdf(sessionId, file);
      updateAfterMerge(result);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to merge PDF');
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  }, [sessionId, setLoading, setError, updateAfterMerge]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    setLoading(true);

    try {
      const annotations = getAllAnnotations();
      const result = await pdfApi.processPdf(
        sessionId,
        pageOrder,
        deletedPages,
        annotations
      );

      // Trigger download
      const link = document.createElement('a');
      link.href = pdfApi.getDownloadUrl(sessionId);
      link.download = 'edited.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save PDF');
    } finally {
      setSaving(false);
      setLoading(false);
    }
  }, [sessionId, pageOrder, deletedPages, getAllAnnotations, setLoading, setError, setSaving]);

  const handleNewFile = useCallback(() => {
    if (sessionId) {
      pdfApi.cleanupSession(sessionId).catch(() => {});
    }
    reset();
  }, [sessionId, reset]);

  const handleToolClick = (toolId) => {
    if (toolId === 'signature') {
      setShowSignaturePad(true);
    } else {
      setEditMode(toolId);
    }
  };

  const getToolIcon = (iconId) => {
    switch (iconId) {
      case 'cursor':
        return (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122"
          />
        );
      case 'text':
        return (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
          />
        );
      case 'highlight':
        return (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
          />
        );
      case 'signature':
        return (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-2">
      <div className="flex items-center justify-between">
        {/* Left side - tools */}
        <div className="flex items-center space-x-1">
          {tools.map((tool) => (
            <button
              key={tool.id}
              onClick={() => handleToolClick(tool.id)}
              className={`flex items-center px-3 py-2 rounded-lg transition-colors ${
                editMode === tool.id
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              title={tool.label}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                {getToolIcon(tool.icon)}
              </svg>
              <span className="ml-2 text-sm font-medium">{tool.label}</span>
            </button>
          ))}

          <div className="w-px h-6 bg-gray-300 mx-2" />

          {/* Merge button */}
          <button
            onClick={handleMergeClick}
            className="flex items-center px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
            title="Merge PDF"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span className="ml-2 text-sm font-medium">Merge PDF</span>
          </button>
          <input
            ref={mergeInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={handleMergeFile}
          />
        </div>

        {/* Right side - actions */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleNewFile}
            className="flex items-center px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span className="ml-2 text-sm font-medium">New File</span>
          </button>

          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            <span className="ml-2 text-sm font-medium">
              {isSaving ? 'Saving...' : 'Save & Download'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default Toolbar;
