
import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { openDB } from 'idb';
import { Document, Page, pdfjs } from 'react-pdf';

import {
  Bookmark,
  BookmarkCheck,
  Trash2,
  ZoomIn,
  ZoomOut,
  Maximize,
  Minimize,
  ChevronDown,
  ChevronUp,
  BookOpen,
  ArrowLeft,
  CheckCircle2
} from 'lucide-react';

import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

const dbPromise = openDB('ReadFlowDB', 2);

function Reader() {
  const { bookId } = useParams();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(true);

  const [pageInput, setPageInput] = useState('1');
  const [pageError, setPageError] = useState('');

  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(800);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);

  const fullscreenRef = useRef(null);
  const pdfContainerRef = useRef(null);

  const sessionId = useRef(crypto.randomUUID());
  const sessionStartedAt = useRef(Date.now());
  const lastSavedAt = useRef(Date.now());
  const durationSeconds = useRef(0);
  const visitedPages = useRef(new Set());

  // Responsive PDF width
  useEffect(() => {
    const container = pdfContainerRef.current;
    if (!container) return;

    const updateWidth = () => {
      setContainerWidth(container.clientWidth);
    };

    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  // Detect fullscreen changes
  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(
        document.fullscreenElement === fullscreenRef.current
      );
    }

    document.addEventListener(
      'fullscreenchange',
      handleFullscreenChange
    );

    return () => {
      document.removeEventListener(
        'fullscreenchange',
        handleFullscreenChange
      );
    };
  }, []);

  // Load book
  useEffect(() => {
    async function loadBook() {
      try {
        const db = await dbPromise;
        const savedBook = await db.get('books', bookId);

        if (savedBook) {
          setBook(savedBook);

          const savedPage = Math.max(
            1,
            savedBook.currentPage || 1
          );

          setPageNumber(savedPage);
          setPageInput(String(savedPage));
          visitedPages.current.add(savedPage);
        }
      } catch (error) {
        console.error('Unable to load book:', error);
      } finally {
        setLoading(false);
      }
    }

    loadBook();
  }, [bookId]);

  // Save reading progress
  async function saveProgress(newPage) {
    if (numPages > 0) {
      newPage = Math.max(1, Math.min(newPage, numPages));
    }

    setPageNumber(newPage);
    setPageInput(String(newPage));
    setPageError('');

    visitedPages.current.add(newPage);

    const db = await dbPromise;
    const latestBook = await db.get('books', bookId);

    if (!latestBook) return;

    const now = Date.now();

    const elapsedSeconds = Math.floor(
      (now - lastSavedAt.current) / 1000
    );

    durationSeconds.current += elapsedSeconds;
    lastSavedAt.current = now;

    const session = {
      id: sessionId.current,
      date: new Date(sessionStartedAt.current)
        .toISOString()
        .slice(0, 10),
      startedAt: sessionStartedAt.current,
      updatedAt: now,
      pagesVisited: Array.from(visitedPages.current),
      durationSeconds: durationSeconds.current
    };

    const sessions = latestBook.sessions || [];

    const existingIndex = sessions.findIndex(
      item => item.id === sessionId.current
    );

    if (existingIndex >= 0) {
      sessions[existingIndex] = session;
    } else {
      sessions.push(session);
    }

    let updatedStatus = latestBook.status || 'Want to Read';

    if (numPages > 0 && newPage >= numPages) {
      updatedStatus = 'Completed';
    } else if (updatedStatus !== 'Completed') {
      updatedStatus = 'Currently Reading';
    }

    const updatedBook = {
      ...latestBook,
      currentPage: newPage,
      status: updatedStatus,
      sessions
    };

    await db.put('books', updatedBook);
    setBook(updatedBook);
  }

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(event) {
      const activeElement = document.activeElement;

      if (
        activeElement &&
        ['INPUT', 'TEXTAREA'].includes(activeElement.tagName)
      ) {
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();

        if (numPages > 0 && pageNumber < numPages) {
          saveProgress(pageNumber + 1);
        }
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();

        if (pageNumber > 1) {
          saveProgress(pageNumber - 1);
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [pageNumber, numPages]);

  // Direct page navigation
  function handleGoToPage(event) {
    event.preventDefault();

    const requestedPage = Number(pageInput);

    if (
      !Number.isInteger(requestedPage) ||
      requestedPage < 1 ||
      requestedPage > numPages
    ) {
      setPageError(`Enter a page number between 1 and ${numPages}.`);
      return;
    }

    saveProgress(requestedPage);
  }

  // Toggle bookmark
  async function toggleBookmark() {
    const db = await dbPromise;
    const latestBook = await db.get('books', bookId);

    if (!latestBook) return;

    const bookmarks = latestBook.bookmarks || [];

    const alreadyBookmarked = bookmarks.some(
      item => item.page === pageNumber
    );

    const updatedBookmarks = alreadyBookmarked
      ? bookmarks.filter(item => item.page !== pageNumber)
      : [
          ...bookmarks,
          { page: pageNumber, createdAt: Date.now() }
        ].sort((a, b) => a.page - b.page);

    const updatedBook = {
      ...latestBook,
      bookmarks: updatedBookmarks
    };

    await db.put('books', updatedBook);
    setBook(updatedBook);
  }

  // Remove bookmark
  async function removeBookmark(page) {
    const db = await dbPromise;
    const latestBook = await db.get('books', bookId);

    if (!latestBook) return;

    const updatedBook = {
      ...latestBook,
      bookmarks: (latestBook.bookmarks || []).filter(
        item => item.page !== page
      )
    };

    await db.put('books', updatedBook);
    setBook(updatedBook);
  }

  function goToBookmark(page) {
    saveProgress(page);
  }

  // Finish reading
  async function finishReading() {
    await saveProgress(pageNumber);

    if (document.fullscreenElement) {
      await document.exitFullscreen();
    }

    navigate('/library');
  }

  function onDocumentLoadSuccess({ numPages }) {
    setNumPages(numPages);

    if (pageNumber > numPages) {
      saveProgress(numPages);
    }
  }

  // Zoom
  function zoomIn() {
    setZoom(current =>
      Math.min(1.5, Number((current + 0.1).toFixed(1)))
    );
  }

  function zoomOut() {
    setZoom(current =>
      Math.max(0.6, Number((current - 0.1).toFixed(1)))
    );
  }

  function resetZoom() {
    setZoom(1);
  }

  // Fullscreen
  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await fullscreenRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error('Fullscreen error:', error);
    }
  }

  const isBookmarked = (book?.bookmarks || []).some(
    item => item.page === pageNumber
  );

  const bookmarks = book?.bookmarks || [];

  const pageWidth = Math.max(
    250,
    Math.min(containerWidth - 48, 850)
  );

  const progress = numPages > 0
    ? Math.min(100, Math.round((pageNumber / numPages) * 100))
    : 0;

  if (loading) {
    return (
      <div className="reader-loading">
        <BookOpen size={30} />
        <p>Preparing your reading space...</p>
      </div>
    );
  }

  if (!book) {
    return (
      <div className="reader-page">
        <div className="reader-not-found">
          <BookOpen size={35} />
          <h2>Book not found</h2>
          <p>This book may have been removed from your library.</p>
          <button onClick={() => navigate('/library')}>
            <ArrowLeft size={17} />
            Back to Library
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="reader-page">

      {/* Book Header */}
      <div className="reader-heading">
        <div className="reader-heading-main">

          <button
            className="reader-back-button"
            onClick={finishReading}
          >
            <ArrowLeft size={17} />
            Back to Library
          </button>

          <div className="reader-book-heading">
            <div className="reader-book-icon">
              <BookOpen size={25} />
            </div>

            <div>
              <p className="reader-eyebrow">YOUR READING SPACE</p>
              <h2>{book.title}</h2>
              <p>By {book.author}</p>
            </div>
          </div>

          {book.status === 'Completed' && (
            <p className="reader-completed">
              <CheckCircle2 size={16} />
              Book Completed!
            </p>
          )}

        </div>

        <div className="reader-header-progress">
          <span>Reading progress</span>
          <strong>{progress}%</strong>
          <div className="reader-header-progress-track">
            <div style={{ width: `${progress}%` }} />
          </div>
          <small>
            Page {pageNumber} of {numPages || '...'}
          </small>
        </div>
      </div>

      <div
        className="reader-fullscreen-area"
        ref={fullscreenRef}
      >

        {/* Reader Toolbar */}
        <div className="reader-toolbar">

          <div className="reader-toolbar-group">
            <span className="reader-toolbar-label">
              PAGE NAVIGATION
            </span>

            <div className="reader-page-controls">
              <button
                disabled={pageNumber <= 1}
                onClick={() => saveProgress(pageNumber - 1)}
              >
                <ArrowLeft size={16} />
                Previous
              </button>

              <span>
                {pageNumber} / {numPages || '...'}
              </span>

              <button
                disabled={numPages === 0 || pageNumber >= numPages}
                onClick={() => saveProgress(pageNumber + 1)}
              >
                Next
                <ArrowLeft className="reader-next-icon" size={16} />
              </button>
            </div>
          </div>

          <form
            className="reader-go-to-form"
            onSubmit={handleGoToPage}
          >
            <label htmlFor="pageInput">Go to page</label>

            <input
              id="pageInput"
              type="number"
              min="1"
              max={numPages}
              value={pageInput}
              onChange={e => {
                setPageInput(e.target.value);
                setPageError('');
              }}
            />

            <button type="submit" disabled={numPages === 0}>
              Go
            </button>
          </form>

          <div className="reader-toolbar-group reader-zoom-group">
            <span className="reader-toolbar-label">ZOOM</span>

            <div className="reader-zoom-controls">
              <button
                onClick={zoomOut}
                disabled={zoom <= 0.6}
                aria-label="Zoom out"
              >
                <ZoomOut size={18} />
              </button>

              <button
                className="reader-zoom-value"
                onClick={resetZoom}
                title="Reset zoom"
              >
                {Math.round(zoom * 100)}%
              </button>

              <button
                onClick={zoomIn}
                disabled={zoom >= 1.5}
                aria-label="Zoom in"
              >
                <ZoomIn size={18} />
              </button>
            </div>
          </div>

          <button
            className="reader-fullscreen-button"
            onClick={toggleFullscreen}
          >
            {isFullscreen ? (
              <>
                <Minimize size={17} />
                Exit Fullscreen
              </>
            ) : (
              <>
                <Maximize size={17} />
                Fullscreen
              </>
            )}
          </button>

        </div>

        {pageError && (
          <p className="reader-error">{pageError}</p>
        )}

        {/* Bookmark Action */}
        <div className="reader-bookmark-action">
          <span>
            {isBookmarked
              ? 'This page is saved in your bookmarks'
              : 'Save this page for later'}
          </span>

          <button
            className={`reader-bookmark-button ${isBookmarked ? 'saved' : ''}`}
            onClick={toggleBookmark}
          >
            {isBookmarked ? (
              <>
                <BookmarkCheck size={17} />
                Remove Bookmark
              </>
            ) : (
              <>
                <Bookmark size={17} />
                Add Bookmark
              </>
            )}
          </button>
        </div>

        {/* PDF Reading Area */}
        <div className="reader-pdf-section">
          <div className="reader-pdf-topline">
            <span>
              <BookOpen size={16} />
              Reading page {pageNumber}
            </span>
            <span>{Math.round(zoom * 100)}% zoom</span>
          </div>

          <div className="pdf-container" ref={pdfContainerRef}>
            <Document
              file={book.file}
              onLoadSuccess={onDocumentLoadSuccess}
              loading={
                <p className="pdf-message">Loading PDF...</p>
              }
              error={
                <p className="pdf-message">
                  Unable to open this PDF.
                </p>
              }
              className="pdf-document"
            >
              <Page
                pageNumber={pageNumber}
                width={pageWidth}
                scale={zoom}
                renderTextLayer={true}
                renderAnnotationLayer={true}
              />
            </Document>
          </div>
        </div>

      </div>

      {/* Collapsible Bookmarks */}
      <div className="reader-bookmark-panel">

        <button
          className="reader-bookmark-toggle"
          onClick={() => setShowBookmarks(!showBookmarks)}
          aria-expanded={showBookmarks}
        >
          <span>
            <Bookmark size={18} />
            My Bookmarks
            <span className="reader-bookmark-count">
              {bookmarks.length}
            </span>
          </span>

          {showBookmarks ? (
            <ChevronUp size={20} />
          ) : (
            <ChevronDown size={20} />
          )}
        </button>

        {showBookmarks && (
          <div className="reader-bookmarks-list">

            {bookmarks.length === 0 ? (
              <div className="reader-no-bookmarks">
                <Bookmark size={25} />
                <p>No bookmarks saved yet.</p>
                <small>Save important pages while reading.</small>
              </div>
            ) : (
              bookmarks.map(item => (
                <div
                  className="reader-bookmark-item"
                  key={item.page}
                >
                  <button
                    className="reader-saved-page"
                    onClick={() => goToBookmark(item.page)}
                  >
                    <BookmarkCheck size={17} />
                    Page {item.page}
                  </button>

                  <button
                    className="reader-remove-bookmark"
                    onClick={() => removeBookmark(item.page)}
                  >
                    <Trash2 size={17} />
                    Remove
                  </button>
                </div>
              ))
            )}

          </div>
        )}

      </div>

    </div>
  );
}

export default Reader;
