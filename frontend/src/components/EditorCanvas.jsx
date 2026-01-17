import React, { useEffect, useRef, useCallback, useState } from 'react';
import { fabric } from 'fabric';
import usePdfStore from '../store/pdfStore';

function EditorCanvas({ pageIndex, width, height, scale }) {
  const canvasRef = useRef(null);
  const fabricRef = useRef(null);
  const [isDrawingHighlight, setIsDrawingHighlight] = useState(false);
  const highlightStartRef = useRef(null);
  const highlightRectRef = useRef(null);

  const {
    editMode,
    annotations,
    addTextAnnotation,
    updateTextAnnotation,
    removeTextAnnotation,
    addHighlightAnnotation,
    removeHighlightAnnotation,
    updateSignatureAnnotation,
    removeSignatureAnnotation
  } = usePdfStore();

  // Initialize Fabric.js canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      selection: editMode === 'select',
      preserveObjectStacking: true,
    });

    fabricRef.current = canvas;

    // Set canvas size
    canvas.setWidth(width * scale);
    canvas.setHeight(height * scale);
    canvas.setZoom(scale);

    return () => {
      canvas.dispose();
      fabricRef.current = null;
    };
  }, [width, height, scale]);

  // Load existing annotations for this page
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    canvas.clear();

    const pageAnnotations = annotations[pageIndex];
    if (!pageAnnotations) return;

    // Load text annotations
    pageAnnotations.texts?.forEach((annot) => {
      const text = new fabric.IText(annot.text || 'Text', {
        left: annot.x,
        top: annot.y,
        fontSize: annot.fontSize || 16,
        fill: annot.fontColor || '#000000',
        fontFamily: 'Helvetica',
        data: { id: annot.id, type: 'text' },
      });
      canvas.add(text);
    });

    // Load highlight annotations
    pageAnnotations.highlights?.forEach((annot) => {
      const rect = new fabric.Rect({
        left: annot.x,
        top: annot.y,
        width: annot.width,
        height: annot.height,
        fill: annot.color || '#FFFF00',
        opacity: annot.opacity || 0.4,
        selectable: editMode === 'select',
        data: { id: annot.id, type: 'highlight' },
      });
      canvas.add(rect);
    });

    // Load signature annotations
    pageAnnotations.signatures?.forEach((annot) => {
      fabric.Image.fromURL(annot.imageData, (img) => {
        img.set({
          left: annot.x,
          top: annot.y,
          scaleX: annot.width / img.width,
          scaleY: annot.height / img.height,
          data: { id: annot.id, type: 'signature' },
        });
        canvas.add(img);
        canvas.renderAll();
      });
    });

    canvas.renderAll();
  }, [pageIndex, annotations, editMode]);

  // Handle edit mode changes
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    canvas.selection = editMode === 'select';
    canvas.forEachObject((obj) => {
      obj.selectable = editMode === 'select';
      obj.evented = editMode === 'select' || obj.data?.type === 'text';
    });
    canvas.renderAll();
  }, [editMode]);

  // Handle canvas clicks for adding annotations
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const handleMouseDown = (e) => {
      if (editMode === 'text' && !e.target) {
        // Add new text at click position
        const pointer = canvas.getPointer(e.e);
        addTextAnnotation(pageIndex, {
          x: pointer.x,
          y: pointer.y,
          text: 'New Text',
          fontSize: 16,
          fontColor: '#000000',
        });
      } else if (editMode === 'highlight' && !e.target) {
        // Start drawing highlight
        const pointer = canvas.getPointer(e.e);
        highlightStartRef.current = { x: pointer.x, y: pointer.y };
        setIsDrawingHighlight(true);

        const rect = new fabric.Rect({
          left: pointer.x,
          top: pointer.y,
          width: 0,
          height: 0,
          fill: '#FFFF00',
          opacity: 0.4,
          selectable: false,
        });
        highlightRectRef.current = rect;
        canvas.add(rect);
      }
    };

    const handleMouseMove = (e) => {
      if (isDrawingHighlight && highlightStartRef.current && highlightRectRef.current) {
        const pointer = canvas.getPointer(e.e);
        const start = highlightStartRef.current;

        const left = Math.min(start.x, pointer.x);
        const top = Math.min(start.y, pointer.y);
        const width = Math.abs(pointer.x - start.x);
        const height = Math.abs(pointer.y - start.y);

        highlightRectRef.current.set({ left, top, width, height });
        canvas.renderAll();
      }
    };

    const handleMouseUp = (e) => {
      if (isDrawingHighlight && highlightStartRef.current && highlightRectRef.current) {
        const rect = highlightRectRef.current;

        if (rect.width > 5 && rect.height > 5) {
          // Save highlight annotation
          addHighlightAnnotation(pageIndex, {
            x: rect.left,
            y: rect.top,
            width: rect.width,
            height: rect.height,
            color: '#FFFF00',
            opacity: 0.4,
          });
        }

        canvas.remove(rect);
        highlightStartRef.current = null;
        highlightRectRef.current = null;
        setIsDrawingHighlight(false);
      }
    };

    canvas.on('mouse:down', handleMouseDown);
    canvas.on('mouse:move', handleMouseMove);
    canvas.on('mouse:up', handleMouseUp);

    return () => {
      canvas.off('mouse:down', handleMouseDown);
      canvas.off('mouse:move', handleMouseMove);
      canvas.off('mouse:up', handleMouseUp);
    };
  }, [editMode, pageIndex, isDrawingHighlight, addTextAnnotation, addHighlightAnnotation]);

  // Handle object modifications
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const handleObjectModified = (e) => {
      const obj = e.target;
      if (!obj || !obj.data) return;

      const { id, type } = obj.data;

      if (type === 'text') {
        updateTextAnnotation(pageIndex, id, {
          x: obj.left,
          y: obj.top,
          text: obj.text,
          fontSize: obj.fontSize,
        });
      } else if (type === 'signature') {
        updateSignatureAnnotation(pageIndex, id, {
          x: obj.left,
          y: obj.top,
          width: obj.width * obj.scaleX,
          height: obj.height * obj.scaleY,
        });
      }
    };

    const handleTextChanged = (e) => {
      const obj = e.target;
      if (!obj || !obj.data || obj.data.type !== 'text') return;

      updateTextAnnotation(pageIndex, obj.data.id, {
        text: obj.text,
      });
    };

    canvas.on('object:modified', handleObjectModified);
    canvas.on('text:changed', handleTextChanged);

    return () => {
      canvas.off('object:modified', handleObjectModified);
      canvas.off('text:changed', handleTextChanged);
    };
  }, [pageIndex, updateTextAnnotation, updateSignatureAnnotation]);

  // Handle delete key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const canvas = fabricRef.current;
        if (!canvas) return;

        const activeObject = canvas.getActiveObject();
        if (activeObject && activeObject.data) {
          const { id, type } = activeObject.data;

          // Don't delete if editing text
          if (type === 'text' && activeObject.isEditing) return;

          if (type === 'text') {
            removeTextAnnotation(pageIndex, id);
          } else if (type === 'highlight') {
            removeHighlightAnnotation(pageIndex, id);
          } else if (type === 'signature') {
            removeSignatureAnnotation(pageIndex, id);
          }

          canvas.remove(activeObject);
          canvas.renderAll();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pageIndex, removeTextAnnotation, removeHighlightAnnotation, removeSignatureAnnotation]);

  // Get cursor style based on edit mode
  const getCursorStyle = () => {
    switch (editMode) {
      case 'text':
        return 'text';
      case 'highlight':
        return 'crosshair';
      case 'signature':
        return 'pointer';
      default:
        return 'default';
    }
  };

  return (
    <div
      className="absolute inset-0"
      style={{ cursor: getCursorStyle() }}
    >
      <canvas ref={canvasRef} />
    </div>
  );
}

export default EditorCanvas;
