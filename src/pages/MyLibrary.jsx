
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { openDB } from 'idb';

import {
  Search,
  Upload,
  Trash2,
  BookOpen,
  Library,
  FileText,
  BookCheck,
  BookMarked
} from 'lucide-react';

const dbPromise = openDB('ReadFlowDB', 2);

function MyLibrary() {
  const navigate = useNavigate();

  const [books, setBooks] = useState([]);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState('');
  const [file, setFile] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [uploading, setUploading] = useState(false);

  // Load existing books
  async function loadBooks() {
    try {
      const db = await dbPromise;
      const allBooks = await db.getAll('books');
      setBooks(allBooks);
    } catch (error) {
      console.error('Loading books error:', error);
      alert('Unable to load books: ' + error.message);
    }
  }

  useEffect(() => {
    loadBooks();
  }, []);

  // Select PDF
  function handleFileChange(event) {
    const selectedFile = event.target.files[0];

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith('.pdf')) {
      alert('Please select a PDF file.');
      event.target.value = '';
      setFile(null);
      return;
    }

    setFile(selectedFile);
  }

  // Upload book
  async function addBook(event) {
    event.preventDefault();

    const form = event.currentTarget;

    if (uploading) return;

    if (!title.trim() || !author.trim()) {
      alert('Please enter the book title and author.');
      return;
    }

    if (!pages || Number(pages) < 1) {
      alert('Please enter a valid page count.');
      return;
    }

    if (!file) {
      alert('Please select a PDF file.');
      return;
    }

    setUploading(true);

    try {
      const db = await dbPromise;

      const newBook = {
        id: crypto.randomUUID(),
        title: title.trim(),
        author: author.trim(),
        pages: Number(pages),
        file: file,
        status: 'Want to Read',
        currentPage: 0,
        bookmarks: [],
        sessions: []
      };

      await db.add('books', newBook);

      await loadBooks();

      setTitle('');
      setAuthor('');
      setPages('');
      setFile(null);
      form.reset();

      alert('Book uploaded successfully!');

    } catch (error) {
      console.error('Upload error:', error);
      alert('Book upload failed: ' + error.message);
    } finally {
      setUploading(false);
    }
  }

  // Update reading status
  async function changeStatus(id, status) {
    try {
      const db = await dbPromise;
      const book = await db.get('books', id);

      if (!book) return;

      await db.put('books', {
        ...book,
        status
      });

      await loadBooks();

    } catch (error) {
      console.error('Status error:', error);
      alert('Unable to update book status.');
    }
  }

  // Delete book
  async function deleteBook(id) {
    if (!window.confirm('Do you want to delete this book?')) {
      return;
    }

    try {
      const db = await dbPromise;
      await db.delete('books', id);
      await loadBooks();

    } catch (error) {
      console.error('Delete error:', error);
      alert('Unable to delete book.');
    }
  }

  // Search and filter
  const filteredBooks = books.filter((book) => {
    const matchesSearch =
      `${book.title} ${book.author}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      filter === 'All' || book.status === filter;

    return matchesSearch && matchesFilter;
  });

  const currentlyReading = books.filter(
    (book) => book.status === 'Currently Reading'
  ).length;

  const completedBooks = books.filter(
    (book) => book.status === 'Completed'
  ).length;

  const wantToRead = books.filter(
    (book) => book.status === 'Want to Read'
  ).length;

  const coverColors = [
    'cover-blue',
    'cover-purple',
    'cover-green',
    'cover-peach',
    'cover-pink',
    'cover-teal'
  ];

  return (
    <div className="library-page">

      {/* Page Heading */}
      <div className="library-page-heading">
        <div>
          <p className="library-eyebrow">
            YOUR PERSONAL COLLECTION
          </p>

          <h2>My Library 📚</h2>

          <p className="library-subtitle">
            Your books, your pace, your reading journey.
          </p>
        </div>

        <div className="library-total">
          <Library size={21} />
          <div>
            <strong>{books.length}</strong>
            <span>Total Books</span>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="library-overview-stats">

        <div className="library-overview-card">
          <div className="library-overview-icon all-books-icon">
            <Library size={21} />
          </div>
          <div>
            <strong>{books.length}</strong>
            <span>Total Books</span>
          </div>
        </div>

        <div className="library-overview-card">
          <div className="library-overview-icon reading-icon">
            <BookOpen size={21} />
          </div>
          <div>
            <strong>{currentlyReading}</strong>
            <span>Currently Reading</span>
          </div>
        </div>

        <div className="library-overview-card">
          <div className="library-overview-icon completed-icon">
            <BookCheck size={21} />
          </div>
          <div>
            <strong>{completedBooks}</strong>
            <span>Completed</span>
          </div>
        </div>

        <div className="library-overview-card">
          <div className="library-overview-icon want-icon">
            <BookMarked size={21} />
          </div>
          <div>
            <strong>{wantToRead}</strong>
            <span>Want to Read</span>
          </div>
        </div>

      </div>

      {/* Upload Section */}
      <div className="library-upload-panel">

        <div className="library-upload-heading">
          <div className="library-upload-icon">
            <Upload size={22} />
          </div>

          <div>
            <h3>Add a New Book</h3>
            <p>Grow your personal reading collection.</p>
          </div>
        </div>

        <form
          className="library-upload-form"
          onSubmit={addBook}
        >

          <div className="library-form-fields">

            <input
              type="text"
              placeholder="Book Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <input
              type="text"
              placeholder="Author Name"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              required
            />

            <input
              type="number"
              placeholder="Total Pages"
              min="1"
              value={pages}
              onChange={(e) => setPages(e.target.value)}
              required
            />

          </div>

          <label className="library-file-upload">
            <FileText size={23} />

            <span>
              <strong>
                {file ? file.name : 'Choose your PDF file'}
              </strong>

              <small>
                {file ? 'PDF selected successfully' : 'PDF format only'}
              </small>
            </span>

            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              required
            />
          </label>

          <button
            type="submit"
            className="library-upload-button"
            disabled={uploading}
          >
            <Upload size={17} />
            {uploading ? 'Uploading...' : 'Upload Book'}
          </button>

        </form>
      </div>

      {/* Book Collection */}
      <div className="library-collection">

        <div className="library-collection-heading">

          <div>
            <h3>Your Books</h3>
            <p>
              {filteredBooks.length} books in your collection
            </p>
          </div>

          <div className="library-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search books..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

        </div>

        {/* Filters */}
        <div className="library-filters">

          <button
            type="button"
            className={filter === 'All' ? 'library-filter active' : 'library-filter'}
            onClick={() => setFilter('All')}
          >
            All
          </button>

          <button
            type="button"
            className={filter === 'Want to Read' ? 'library-filter active' : 'library-filter'}
            onClick={() => setFilter('Want to Read')}
          >
            Want to Read
          </button>

          <button
            type="button"
            className={filter === 'Currently Reading' ? 'library-filter active' : 'library-filter'}
            onClick={() => setFilter('Currently Reading')}
          >
            Currently Reading
          </button>

          <button
            type="button"
            className={filter === 'Completed' ? 'library-filter active' : 'library-filter'}
            onClick={() => setFilter('Completed')}
          >
            Completed
          </button>

        </div>

        {/* Book Cards */}
        <div className="library-book-grid">

          {filteredBooks.map((book, index) => {

            const progress = book.pages > 0
              ? Math.min(
                  100,
                  Math.max(
                    0,
                    ((book.currentPage || 0) / book.pages) * 100
                  )
                )
              : 0;

            let statusClass = 'want';

            if (book.status === 'Completed') {
              statusClass = 'completed';
            } else if (book.status === 'Currently Reading') {
              statusClass = 'reading';
            }

            return (
              <div
                className="library-book-card"
                key={book.id}
              >

                <div className={
                  'library-book-cover ' +
                  coverColors[index % coverColors.length]
                }>
                  <div className="library-cover-decoration">
                    <BookOpen size={35} />
                  </div>

                  <div className="library-cover-title">
                    <span>READFLOW COLLECTION</span>
                    <h3>{book.title}</h3>
                    <p>{book.author}</p>
                  </div>

                  <div className="library-cover-footer">
                    PERSONAL LIBRARY
                  </div>
                </div>

                <div className="library-book-details">

                  <span className={'library-status ' + statusClass}>
                    {book.status}
                  </span>

                  <h4>{book.title}</h4>

                  <p className="library-author">
                    By {book.author}
                  </p>

                  <p className="library-page-count">
                    <FileText size={15} />
                    {book.pages} pages
                  </p>

                  <div className="library-progress">
                    <div>
                      <span>Reading progress</span>
                      <strong>{Math.round(progress)}%</strong>
                    </div>

                    <div className="library-progress-track">
                      <div style={{ width: progress + '%' }} />
                    </div>
                  </div>

                  <select
                    value={book.status}
                    onChange={(e) =>
                      changeStatus(book.id, e.target.value)
                    }
                  >
                    <option>Want to Read</option>
                    <option>Currently Reading</option>
                    <option>Completed</option>
                  </select>

                  <button
                    type="button"
                    className="library-read-button"
                    onClick={() =>
                      navigate('/reader/' + book.id)
                    }
                  >
                    <BookOpen size={16} />
                    Read Book
                  </button>

                  <button
                    type="button"
                    className="library-delete-button"
                    onClick={() => deleteBook(book.id)}
                  >
                    <Trash2 size={15} />
                    Delete Book
                  </button>

                </div>
              </div>
            );
          })}

        </div>

        {/* Empty State */}
        {filteredBooks.length === 0 && (
          <div className="library-empty-state">

            <Library size={38} />

            <h3>
              {books.length === 0
                ? 'Your library is waiting!'
                : 'No books found'}
            </h3>

            <p>
              {books.length === 0
                ? 'Upload your first PDF book to start building your collection.'
                : 'Try another search term or change the selected filter.'}
            </p>

          </div>
        )}

      </div>
    </div>
  );
}

export default MyLibrary;
