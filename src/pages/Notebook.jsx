
import { useEffect, useState } from 'react';
import { openDB } from 'idb';

import {
  NotebookPen,
  Search,
  Trash2,
  Pencil,
  BookOpen,
  Plus,
  Save,
  X,
  FileText,
  StickyNote,
  BookMarked
} from 'lucide-react';

const dbPromise = openDB('ReadFlowDB', 2);

function Notebook() {
  const [notes, setNotes] = useState([]);
  const [books, setBooks] = useState([]);

  const [bookId, setBookId] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [search, setSearch] = useState('');
  const [editId, setEditId] = useState(null);

  async function loadData() {
    try {
      const db = await dbPromise;
      const savedNotes = await db.getAll('notes');
      const savedBooks = await db.getAll('books');

      setNotes(savedNotes);
      setBooks(savedBooks);
    } catch (error) {
      console.error('Unable to load notebook:', error);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function saveNote(e) {
    e.preventDefault();

    if (!bookId) {
      alert('Please select a book.');
      return;
    }

    if (!title.trim() || !content.trim()) {
      alert('Please enter a note title and content.');
      return;
    }

    try {
      const db = await dbPromise;

      const existingNote = editId
        ? await db.get('notes', editId)
        : null;

      const note = {
        id: editId || crypto.randomUUID(),
        bookId,
        title: title.trim(),
        content: content.trim(),
        createdAt: existingNote?.createdAt || Date.now(),
        updatedAt: Date.now()
      };

      await db.put('notes', note);

      setTitle('');
      setContent('');
      setBookId('');
      setEditId(null);

      await loadData();

      alert(editId ? 'Note updated successfully!' : 'Note saved successfully!');
    } catch (error) {
      console.error('Unable to save note:', error);
      alert('Unable to save this note. Please try again.');
    }
  }

  function editNote(note) {
    setEditId(note.id);
    setBookId(note.bookId);
    setTitle(note.title);
    setContent(note.content);

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  function cancelEdit() {
    setEditId(null);
    setBookId('');
    setTitle('');
    setContent('');
  }

  async function deleteNote(id) {
    if (!window.confirm('Are you sure you want to delete this note?')) {
      return;
    }

    try {
      const db = await dbPromise;
      await db.delete('notes', id);

      if (editId === id) {
        cancelEdit();
      }

      await loadData();
    } catch (error) {
      console.error('Unable to delete note:', error);
      alert('Unable to delete this note. Please try again.');
    }
  }

  const filteredNotes = notes.filter((note) => {
    const book = books.find((item) => item.id === note.bookId);
    const searchText =
      `${note.title} ${note.content} ${book?.title || ''}`;

    return searchText.toLowerCase().includes(search.toLowerCase());
  });

  const totalNotes = notes.length;
  const booksWithNotes = new Set(notes.map(note => note.bookId)).size;
  const totalBooks = books.length;

  return (
    <div className="notebook-page">

      {/* Page Header */}
      <div className="notebook-heading">
        <div>
          <p className="notebook-eyebrow">YOUR PERSONAL KNOWLEDGE SPACE</p>
          <h2>Knowledge Notebook</h2>
          <p className="notebook-subtitle">
            Collect important ideas, thoughts and knowledge from your reading.
          </p>
        </div>

        <div className="notebook-heading-icon">
          <NotebookPen size={29} />
        </div>
      </div>

      {/* Statistics */}
      <div className="notebook-stats-grid">

        <div className="notebook-stat-card">
          <div className="notebook-stat-icon notebook-stat-purple">
            <StickyNote size={21} />
          </div>
          <div>
            <p>Total Notes</p>
            <h3>{totalNotes}</h3>
          </div>
        </div>

        <div className="notebook-stat-card">
          <div className="notebook-stat-icon notebook-stat-blue">
            <BookOpen size={21} />
          </div>
          <div>
            <p>Books with Notes</p>
            <h3>{booksWithNotes}</h3>
          </div>
        </div>

        <div className="notebook-stat-card">
          <div className="notebook-stat-icon notebook-stat-green">
            <BookMarked size={21} />
          </div>
          <div>
            <p>Books in Library</p>
            <h3>{totalBooks}</h3>
          </div>
        </div>

      </div>

      {/* Note Editor */}
      <div className="notebook-editor">

        <div className="notebook-editor-heading">
          <div className="notebook-editor-title">
            <div className="notebook-editor-icon">
              {editId ? <Pencil size={20} /> : <Plus size={20} />}
            </div>

            <div>
              <h3>{editId ? 'Edit Your Note' : 'Create a New Note'}</h3>
              <p>
                {editId
                  ? 'Make changes to your saved note.'
                  : 'Write down something worth remembering.'}
              </p>
            </div>
          </div>

          {editId && (
            <button
              type="button"
              className="notebook-cancel-button"
              onClick={cancelEdit}
            >
              <X size={16} />
              Cancel
            </button>
          )}
        </div>

        <form className="notebook-form" onSubmit={saveNote}>

          <div className="notebook-form-row">

            <div className="notebook-field">
              <label htmlFor="notebook-book">Choose a Book</label>

              <select
                id="notebook-book"
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
                required
              >
                <option value="">Select a book</option>

                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.title}
                  </option>
                ))}
              </select>

              {books.length === 0 && (
                <small>Upload a book in My Library before creating notes.</small>
              )}
            </div>

            <div className="notebook-field">
              <label htmlFor="notebook-title">Note Title</label>

              <input
                id="notebook-title"
                type="text"
                placeholder="Enter a title for your note"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

          </div>

          <div className="notebook-field">
            <label htmlFor="notebook-content">Your Notes</label>

            <textarea
              id="notebook-content"
              placeholder="Write your important points, summaries, ideas, quotes or reflections here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows="6"
              required
            />
          </div>

          <div className="notebook-form-footer">
            <span>
              <FileText size={15} />
              Your notes are saved in your personal library.
            </span>

            <button
              type="submit"
              className="notebook-save-button"
              disabled={books.length === 0}
            >
              <Save size={17} />
              {editId ? 'Update Note' : 'Save Note'}
            </button>
          </div>

        </form>
      </div>

      {/* Notes Collection */}
      <div className="notebook-collection">

        <div className="notebook-collection-heading">
          <div>
            <h3>My Notes</h3>
            <p>
              {filteredNotes.length} of {totalNotes} notes
            </p>
          </div>

          <div className="notebook-search-box">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search notes or books..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Notes Grid */}
        <div className="notebook-notes-grid">

          {filteredNotes.map((note) => {
            const book = books.find(
              (item) => item.id === note.bookId
            );

            return (
              <div className="notebook-note-card" key={note.id}>

                <div className="notebook-note-card-top">
                  <div className="notebook-note-icon">
                    <NotebookPen size={20} />
                  </div>

                  <span className="notebook-note-label">
                    PERSONAL NOTE
                  </span>
                </div>

                <h4>{note.title}</h4>

                <div className="notebook-note-book">
                  <BookOpen size={15} />
                  <span>{book?.title || 'Book unavailable'}</span>
                </div>

                <p className="notebook-note-content">
                  {note.content}
                </p>

                <div className="notebook-note-footer">

                  <button
                    type="button"
                    className="notebook-edit-button"
                    onClick={() => editNote(note)}
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    type="button"
                    className="notebook-delete-button"
                    onClick={() => deleteNote(note.id)}
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>

                </div>

              </div>
            );
          })}

          {filteredNotes.length === 0 && (
            <div className="notebook-empty-state">
              <div className="notebook-empty-icon">
                {search ? <Search size={28} /> : <NotebookPen size={28} />}
              </div>

              <h4>
                {search ? 'No matching notes found' : 'Your notebook is empty'}
              </h4>

              <p>
                {search
                  ? 'Try searching with a different title, book or keyword.'
                  : 'Start saving useful ideas and important points from your books.'}
              </p>

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                >
                  Clear Search
                </button>
              )}
            </div>
          )}

        </div>
      </div>

    </div>
  );
}

export default Notebook;
