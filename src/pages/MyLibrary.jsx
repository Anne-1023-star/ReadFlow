
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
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

const dbPromise = openDB('ReadFlowDB', 2, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('books')) {
      db.createObjectStore('books', { keyPath: 'id' });
    }
  }
});

function MyLibrary() {
  const navigate = useNavigate();

  const [books, setBooks] = useState([]);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [pages, setPages] = useState('');
  const [file, setFile] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  async function loadBooks() {
    const db = await dbPromise;
    const savedBooks = await db.getAll('books');
    setBooks(savedBooks);
  }

  useEffect(() => {
    loadBooks();
  }, []);

  async function addBook(e) {
    e.preventDefault();

    if (!file || file.type !== 'application/pdf') {
      alert('Please select a valid PDF file.');
      return;
    }

    if (!title.trim() || !author.trim() || Number(pages) < 1) {
      alert('Please enter valid book details.');
      return;
    }

    const newBook = {
      id: crypto.randomUUID(),
      title: title.trim(),
      author: author.trim(),
      pages: Number(pages),
      file,
      status: 'Want to Read',
      currentPage: 0
    };

    const db = await dbPromise;
    await db.add('books', newBook);

    setTitle('');
    setAuthor('');
    setPages('');
    setFile(null);

    e.target.reset();

    await loadBooks();
    alert('Book uploaded successfully!');
  }

  async function changeStatus(id, status) {
    const db = await dbPromise;
    const book = await db.get('books', id);

    if (book) {
      await db.put('books', { ...book, status });
      await loadBooks();
    }
  }

  async function deleteBook(id) {
    if (!window.confirm('Are you sure you want to delete this book?')) {
      return;
    }

    const db = await dbPromise;
    await db.delete('books', id);
    await loadBooks();
  }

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
    book => book.status === 'Currently Reading'
  ).length;

  const completedBooks = books.filter(
    book => book.status === 'Completed'
  ).length;

  const wantToRead = books.filter(
    book => book.status === 'Want to Read'
  ).length;

  return (
    <div className="library-page">

      {/* Page Heading */}
      <div className="library-page-heading">
        <div>
          <p className="library-eyebrow">YOUR PERSONAL COLLECTION</p>
          <h2>My Library <span>📚</span></h2>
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

      {/* Library Statistics */}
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

        <form className="library-upload-form" onSubmit={addBook}>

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
              accept="application/pdf,.pdf"
              onChange={(e) => setFile(e.target.files[0] || null)}
              required
            />
          </label>

          <button type="submit" className="library-upload-button">
            <Upload size={17} />
            Upload Book
          </button>

        </form>
      </div>

      {/* Book Collection */}
      <div className="library-collection">

        <div className="library-collection-heading">
          <div>
            <h3>Your Books</h3>
            <p>{filteredBooks.length} books in your collection</p>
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
          {['All', 'Want to Read', 'Currently Reading', 'Completed'].map(
            (item) => (
              <button
                key={item}
                className={
                  filter === item
                    ? 'library-filter active'
                    : 'library-filter'
                }
                onClick={() => setFilter(item)}
                type="button"
              >
                {item}
              </button>
            )
          )}
        </div>

        {/* Book Cards */}
        <div className="library-book-grid">

          {filteredBooks.map((book, index) => {

            const progress = book.pages > 0
              ? Math.min(
                  100,
                  Math.max(
                    0,
                    (book.currentPage / book.pages) * 100
                  )
                )
              : 0;

            const coverColors = [
              'cover-blue',
              'cover-purple',
              'cover-green',
              'cover-peach',
              'cover-pink',
              'cover-teal'
            ];

            return (
              <div className="library-book-card" key={book.id}>

                <div className={`library-book-cover ${coverColors[index % coverColors.length]}`}>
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

                  <span className={`library-status ${
                    book.status === 'Completed'
                      ? 'completed'
                      : book.status === 'Currently Reading'
                      ? 'reading'
                      : 'want'
                  }`}>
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
                      <div style={{ width: `${progress}%` }} />
                    </div>

                  </div>

                  <select
                    value={book.status}
                    onChange={(e) => changeStatus(book.id, e.target.value)}
                    aria-label={`Reading status for ${book.title}`}
                  >
                    <option>Want to Read</option>
                    <option>Currently Reading</option>
                    <option>Completed</option>
                  </select>

                  <button
                    className="library-read-button"
                    onClick={() => navigate(`/reader/${book.id}`)}
                  >
                    <BookOpen size={16} />
                    Read Book
                  </button>

                  <button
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
