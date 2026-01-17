import React, { useCallback, useState } from 'react';
import usePdfStore from '../store/pdfStore';
import pdfApi from '../services/api';

function FileUpload() {
  const { setLoading, setError, initializePdf } = usePdfStore();
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = useCallback(async (file) => {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please upload a PDF file');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await pdfApi.uploadPdf(file);
      initializePdf(result);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to upload PDF');
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, initializePdf]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback((e) => {
    const file = e.target.files[0];
    handleFile(file);
  }, [handleFile]);

  return (
    <div
      className={`w-full max-w-xl p-8 border-2 border-dashed rounded-xl transition-all duration-200 ${
        isDragging
          ? 'border-primary-500 bg-primary-50'
          : 'border-gray-300 bg-white hover:border-gray-400'
      }`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <div className="text-center">
        <svg
          className={`mx-auto h-16 w-16 ${
            isDragging ? 'text-primary-500' : 'text-gray-400'
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <h3 className="mt-4 text-lg font-medium text-gray-900">
          Upload your PDF
        </h3>
        <p className="mt-2 text-sm text-gray-500">
          Drag and drop your file here, or click to browse
        </p>
        <label className="mt-4 inline-block">
          <span className="px-4 py-2 bg-primary-600 text-white rounded-lg cursor-pointer hover:bg-primary-700 transition-colors">
            Choose File
          </span>
          <input
            type="file"
            className="hidden"
            accept=".pdf"
            onChange={handleInputChange}
          />
        </label>
        <p className="mt-4 text-xs text-gray-400">
          PDF files only, up to 50MB
        </p>
      </div>
    </div>
  );
}

export default FileUpload;
