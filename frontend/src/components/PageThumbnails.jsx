import React, { useCallback } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import usePdfStore from '../store/pdfStore';

const ITEM_TYPE = 'PAGE_THUMBNAIL';

function DraggableThumbnail({ pageIndex, index, thumbnail, isSelected, isDeleted, onSelect, onDelete, onRestore, movePage }) {
  const ref = React.useRef(null);

  const [{ isDragging }, drag] = useDrag({
    type: ITEM_TYPE,
    item: { index, pageIndex },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
    canDrag: !isDeleted,
  });

  const [{ isOver }, drop] = useDrop({
    accept: ITEM_TYPE,
    hover: (item, monitor) => {
      if (!ref.current) return;
      const dragIndex = item.index;
      const hoverIndex = index;

      if (dragIndex === hoverIndex) return;

      movePage(dragIndex, hoverIndex);
      item.index = hoverIndex;
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  drag(drop(ref));

  return (
    <div
      ref={ref}
      className={`relative p-2 cursor-pointer transition-all ${
        isDragging ? 'opacity-50 scale-95' : ''
      } ${isOver ? 'bg-primary-100' : ''}`}
      onClick={() => !isDeleted && onSelect(pageIndex)}
    >
      <div
        className={`relative rounded-lg overflow-hidden border-2 transition-all ${
          isSelected
            ? 'border-primary-500 shadow-lg'
            : 'border-transparent hover:border-gray-300'
        } ${isDeleted ? 'opacity-40' : ''}`}
      >
        <img
          src={thumbnail}
          alt={`Page ${pageIndex + 1}`}
          className="w-full h-auto"
          draggable={false}
        />

        {/* Page number badge */}
        <div className="absolute bottom-1 left-1 bg-black bg-opacity-60 text-white text-xs px-1.5 py-0.5 rounded">
          {pageIndex + 1}
        </div>

        {/* Delete/Restore button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            isDeleted ? onRestore(pageIndex) : onDelete(pageIndex);
          }}
          className={`absolute top-1 right-1 p-1 rounded-full transition-colors ${
            isDeleted
              ? 'bg-green-500 hover:bg-green-600 text-white'
              : 'bg-red-500 hover:bg-red-600 text-white'
          }`}
          title={isDeleted ? 'Restore page' : 'Delete page'}
        >
          {isDeleted ? (
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          ) : (
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          )}
        </button>

        {/* Deleted overlay */}
        {isDeleted && (
          <div className="absolute inset-0 flex items-center justify-center bg-red-500 bg-opacity-20">
            <span className="text-red-600 font-medium text-xs">Deleted</span>
          </div>
        )}
      </div>
    </div>
  );
}

function PageThumbnails() {
  const {
    pages,
    pageOrder,
    deletedPages,
    thumbnails,
    currentPage,
    setCurrentPage,
    deletePage,
    restorePage,
    reorderPages
  } = usePdfStore();

  const movePage = useCallback((fromIndex, toIndex) => {
    const newOrder = [...pageOrder];
    const [removed] = newOrder.splice(fromIndex, 1);
    newOrder.splice(toIndex, 0, removed);
    reorderPages(newOrder);
  }, [pageOrder, reorderPages]);

  // Show all pages, with deleted ones marked
  const allPageIndices = Array.from({ length: pages.length }, (_, i) => i);

  return (
    <div className="p-2">
      <div className="text-xs font-medium text-gray-500 uppercase tracking-wider px-2 mb-2">
        Pages ({pageOrder.length} / {pages.length})
      </div>

      {/* Active pages (in current order) */}
      <div className="space-y-1">
        {pageOrder.map((pageIndex, index) => (
          <DraggableThumbnail
            key={`active-${pageIndex}`}
            pageIndex={pageIndex}
            index={index}
            thumbnail={thumbnails[pageIndex]}
            isSelected={currentPage === pageIndex}
            isDeleted={false}
            onSelect={setCurrentPage}
            onDelete={deletePage}
            onRestore={restorePage}
            movePage={movePage}
          />
        ))}
      </div>

      {/* Deleted pages section */}
      {deletedPages.length > 0 && (
        <>
          <div className="text-xs font-medium text-gray-400 uppercase tracking-wider px-2 mt-4 mb-2">
            Deleted ({deletedPages.length})
          </div>
          <div className="space-y-1">
            {deletedPages.map((pageIndex) => (
              <DraggableThumbnail
                key={`deleted-${pageIndex}`}
                pageIndex={pageIndex}
                index={-1}
                thumbnail={thumbnails[pageIndex]}
                isSelected={false}
                isDeleted={true}
                onSelect={() => {}}
                onDelete={deletePage}
                onRestore={restorePage}
                movePage={() => {}}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default PageThumbnails;
