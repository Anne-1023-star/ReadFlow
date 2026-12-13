
import { useEffect, useState } from 'react';
import { openDB } from 'idb';
import { useNavigate } from 'react-router-dom';
import { BookOpen } from 'lucide-react';

const dbPromise = openDB('ReadFlowDB', 2);

function ReaderLibrary() {
  const [books, setBooks] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    async function loadBooks() {
      const db = await dbPromise;
      const allBooks = await db.getAll('books');
      setBooks(allBooks);
    }

    loadBooks();
  }, []);

  return (
    <div className="library-page">
      <h2>PDF Reader</h2>
      <p>Select a book from your library to continue reading.</p>

      {books.length === 0 ? (
        <div>
          <p>No PDF books uploaded yet.</p>
          <button
            className="upload-button"
            onClick={() => navigate('/library')}
          >
            Go to My Library
          </button>
        </div>
      ) : (
        <div className="book-grid">
          {books.map((book) => (
            <div className="book-card" key={book.id}>
              <BookOpen size={28} />
              <h4>{book.title}</h4>
              <p>Author: {book.author}</p>
              <p>Pages: {book.pages}</p>
              <p>Status: {book.status}</p>

              <button
                className="upload-button"
                onClick={() => navigate(`/reader/${book.id}`)}
              >
                Open Book
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ReaderLibrary;
