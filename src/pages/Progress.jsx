
import { useEffect, useState } from 'react';
import { openDB } from 'idb';

import {
  BookOpen,
  CheckCircle,
  Clock,
  TrendingUp,
  CalendarDays,
  BookCheck,
  Target,
  Flame,
  Award,
  History,
  FileText
} from 'lucide-react';

const dbPromise = openDB('ReadFlowDB', 2);

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes === 0) {
    return `${remainingSeconds} sec`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours > 0) {
    return `${hours} hr ${remainingMinutes} min`;
  }

  return `${minutes} min ${remainingSeconds} sec`;
}

function formatDate(date) {
  return new Date(date + 'T00:00:00').toLocaleDateString(
    'en-IN',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }
  );
}

function Progress() {
  const [books, setBooks] = useState([]);

  useEffect(() => {
    async function loadBooks() {
      try {
        const db = await dbPromise;
        const savedBooks = await db.getAll('books');
        setBooks(savedBooks);
      } catch (error) {
        console.error('Unable to load reading progress:', error);
      }
    }

    loadBooks();
  }, []);

  // Book statistics
  const totalBooks = books.length;

  const completedBooks = books.filter(
    book => book.status === 'Completed'
  ).length;

  const currentlyReading = books.filter(
    book => book.status === 'Currently Reading'
  ).length;

  const wantToRead = books.filter(
    book => book.status === 'Want to Read'
  ).length;

  // Overall page statistics
  const totalPages = books.reduce(
    (sum, book) => sum + Number(book.pages || 0),
    0
  );

  const pagesRead = books.reduce(
    (sum, book) => {
      const read = book.status === 'Completed'
        ? Number(book.pages || 0)
        : Math.min(
            Number(book.currentPage || 0),
            Number(book.pages || 0)
          );

      return sum + read;
    },
    0
  );

  const remainingPages = Math.max(0, totalPages - pagesRead);

  const percentage = totalPages > 0
    ? Math.round((pagesRead / totalPages) * 100)
    : 0;

  // Collect reading sessions
  const readingSessions = books.flatMap(book =>
    (book.sessions || []).map(session => ({
      ...session,
      bookTitle: book.title || 'Untitled'
    }))
  ).sort((a, b) => Number(b.startedAt || 0) - Number(a.startedAt || 0));

  const totalReadingSeconds = readingSessions.reduce(
    (sum, session) =>
      sum + Number(session.durationSeconds || 0),
    0
  );

  // Daily reading activity
  const dailyActivity = Object.values(
    readingSessions.reduce((activity, session) => {
      const date = session.date;

      if (!date) return activity;

      if (!activity[date]) {
        activity[date] = {
          date,
          pages: new Set(),
          sessions: 0,
          duration: 0
        };
      }

      (session.pagesVisited || []).forEach(page => {
        activity[date].pages.add(
          `${session.bookTitle}-${page}`
        );
      });

      activity[date].sessions += 1;

      activity[date].duration += Number(
        session.durationSeconds || 0
      );

      return activity;
    }, {})
  ).map(day => ({
    ...day,
    pages: day.pages.size
  })).sort((a, b) => b.date.localeCompare(a.date));

  // Most active reading day
  const mostActiveDay = dailyActivity.reduce(
    (best, day) => day.pages > (best?.pages || 0) ? day : best,
    null
  );

  const bookStats = [
    {
      title: 'Total Books',
      value: totalBooks,
      icon: BookOpen,
      color: 'progress-blue'
    },
    {
      title: 'Completed Books',
      value: completedBooks,
      icon: BookCheck,
      color: 'progress-green'
    },
    {
      title: 'Currently Reading',
      value: currentlyReading,
      icon: TrendingUp,
      color: 'progress-purple'
    },
    {
      title: 'Want to Read',
      value: wantToRead,
      icon: Target,
      color: 'progress-orange'
    }
  ];

  const pageStats = [
    {
      title: 'Total Pages',
      value: totalPages,
      icon: FileText,
      color: 'progress-blue'
    },
    {
      title: 'Pages Read',
      value: pagesRead,
      icon: CheckCircle,
      color: 'progress-green'
    },
    {
      title: 'Remaining Pages',
      value: remainingPages,
      icon: Clock,
      color: 'progress-orange'
    },
    {
      title: 'Overall Progress',
      value: `${percentage}%`,
      icon: TrendingUp,
      color: 'progress-purple'
    }
  ];

  return (
    <div className="progress-page">

      {/* Page Header */}
      <div className="progress-heading">
        <div>
          <p className="progress-eyebrow">YOUR READING JOURNEY</p>
          <h2>Reading Progress</h2>
          <p>
            Monitor your reading habits, milestones and achievements.
          </p>
        </div>

        <div className="progress-heading-icon">
          <TrendingUp size={30} />
        </div>
      </div>

      {/* Book Statistics */}
      <div className="progress-section-heading">
        <div>
          <h3>Book Statistics</h3>
          <p>An overview of your personal library.</p>
        </div>
      </div>

      <div className="progress-stats-grid">
        {bookStats.map(item => {
          const Icon = item.icon;

          return (
            <div className="progress-stat-card" key={item.title}>
              <div className={`progress-stat-icon ${item.color}`}>
                <Icon size={22} />
              </div>

              <div>
                <p>{item.title}</p>
                <h3>{item.value}</h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* Overall Page Progress */}
      <div className="progress-section-heading progress-second-heading">
        <div>
          <h3>Overall Reading Progress</h3>
          <p>See how far you have progressed through your books.</p>
        </div>
      </div>

      <div className="progress-overview-card">

        <div className="progress-overview-top">
          <div>
            <p className="progress-overview-label">TOTAL READING COMPLETION</p>
            <h3>{percentage}%</h3>
            <p className="progress-overview-description">
              {pagesRead} pages completed out of {totalPages} pages.
            </p>
          </div>

          <div className="progress-overview-icon">
            <Award size={27} />
          </div>
        </div>

        <div className="progress-overview-track">
          <div
            className="progress-overview-fill"
            style={{ width: `${percentage}%` }}
          />
        </div>

        <div className="progress-overview-footer">
          <span>{pagesRead} pages read</span>
          <span>{remainingPages} pages remaining</span>
        </div>

      </div>

      <div className="progress-stats-grid progress-page-stats">
        {pageStats.map(item => {
          const Icon = item.icon;

          return (
            <div className="progress-stat-card" key={item.title}>
              <div className={`progress-stat-icon ${item.color}`}>
                <Icon size={22} />
              </div>

              <div>
                <p>{item.title}</p>
                <h3>{item.value}</h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* Book-wise Progress */}
      <div className="progress-section-heading progress-second-heading">
        <div>
          <h3>Book-wise Progress</h3>
          <p>Track the completion of each book separately.</p>
        </div>

        <div className="progress-section-icon">
          <BookOpen size={20} />
        </div>
      </div>

      {books.length === 0 ? (
        <div className="progress-empty-state">
          <BookOpen size={32} />
          <h4>No books available</h4>
          <p>Upload a book to start tracking your reading progress.</p>
        </div>
      ) : (
        <div className="progress-book-list">
          {books.map(book => {
            const read = book.status === 'Completed'
              ? Number(book.pages || 0)
              : Math.min(
                  Number(book.currentPage || 0),
                  Number(book.pages || 0)
                );

            const total = Number(book.pages || 0);

            const percent = book.status === 'Completed'
              ? 100
              : total > 0
                ? Math.round((read / total) * 100)
                : 0;

            return (
              <div className="progress-book-card" key={book.id}>

                <div className="progress-book-top">
                  <div className="progress-book-icon">
                    <BookOpen size={21} />
                  </div>

                  <div className="progress-book-info">
                    <h4>{book.title}</h4>
                    <p>{read} of {total} pages read</p>
                  </div>

                  <span className={`progress-status ${
                    book.status === 'Completed'
                      ? 'status-completed'
                      : book.status === 'Currently Reading'
                        ? 'status-reading'
                        : 'status-want'
                  }`}>
                    {book.status || 'Want to Read'}
                  </span>
                </div>

                <div className="progress-book-track">
                  <div
                    className={`progress-book-fill ${
                      percent === 100 ? 'progress-complete-fill' : ''
                    }`}
                    style={{ width: `${percent}%` }}
                  />
                </div>

                <div className="progress-book-footer">
                  <span>{percent}% completed</span>
                  <span>
                    {Math.max(0, total - read)} pages remaining
                  </span>
                </div>

                {percent === 100 && (
                  <div className="progress-book-completed">
                    <CheckCircle size={15} />
                    Successfully completed!
                  </div>
                )}

              </div>
            );
          })}
        </div>
      )}

      {/* Reading Activity */}
      <div className="progress-section-heading progress-second-heading">
        <div>
          <h3>Reading Activity</h3>
          <p>Your recorded reading sessions and time.</p>
        </div>
      </div>

      <div className="progress-stats-grid progress-activity-stats">

        <div className="progress-stat-card">
          <div className="progress-stat-icon progress-blue">
            <CalendarDays size={22} />
          </div>
          <div>
            <p>Total Sessions</p>
            <h3>{readingSessions.length}</h3>
          </div>
        </div>

        <div className="progress-stat-card">
          <div className="progress-stat-icon progress-orange">
            <Clock size={22} />
          </div>
          <div>
            <p>Total Reading Time</p>
            <h3>{formatDuration(totalReadingSeconds)}</h3>
          </div>
        </div>

      </div>

      {/* Most Active Day */}
      {mostActiveDay && (
        <div className="progress-active-day">
          <div className="progress-active-icon">
            <Flame size={24} />
          </div>

          <div>
            <p>MOST ACTIVE READING DAY</p>
            <h4>{formatDate(mostActiveDay.date)}</h4>
            <span>
              {mostActiveDay.pages} pages visited
            </span>
          </div>
        </div>
      )}

      {/* Session History */}
      <div className="progress-section-heading progress-second-heading">
        <div>
          <h3>Reading Session History</h3>
          <p>Details of your recorded reading sessions.</p>
        </div>

        <div className="progress-section-icon">
          <History size={20} />
        </div>
      </div>

      {readingSessions.length === 0 ? (
        <div className="progress-empty-state">
          <Clock size={32} />
          <h4>No reading activity yet</h4>
          <p>
            Open a book and start reading to record your first session.
          </p>
        </div>
      ) : (
        <div className="progress-session-list">
          {readingSessions.map((session, index) => (
            <div
              className="progress-session-card"
              key={`${session.id}-${session.bookTitle}-${index}`}
            >
              <div className="progress-session-icon">
                <BookOpen size={20} />
              </div>

              <div className="progress-session-content">
                <h4>{session.bookTitle}</h4>

                <p>
                  <CalendarDays size={14} />
                  {session.date
                    ? formatDate(session.date)
                    : 'Date not available'}
                </p>

                <p>
                  <FileText size={14} />
                  Pages visited:{' '}
                  {session.pagesVisited?.length
                    ? [...session.pagesVisited]
                        .sort((a, b) => a - b)
                        .join(', ')
                    : 'No pages recorded'}
                </p>

                <p>
                  <Clock size={14} />
                  {formatDuration(
                    Number(session.durationSeconds || 0)
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Daily Reading Summary */}
      <div className="progress-section-heading progress-second-heading">
        <div>
          <h3>Daily Reading Summary</h3>
          <p>A day-by-day overview of your reading activity.</p>
        </div>

        <div className="progress-section-icon">
          <CalendarDays size={20} />
        </div>
      </div>

      {dailyActivity.length === 0 ? (
        <div className="progress-empty-state">
          <CalendarDays size={32} />
          <h4>No daily activity available</h4>
          <p>Your daily reading summary will appear here.</p>
        </div>
      ) : (
        <div className="progress-daily-list">
          {dailyActivity.map(day => (
            <div className="progress-daily-card" key={day.date}>
              <div className="progress-daily-date">
                <div className="progress-daily-icon">
                  <CalendarDays size={19} />
                </div>

                <div>
                  <h4>{formatDate(day.date)}</h4>
                  <p>{day.sessions} reading sessions</p>
                </div>
              </div>

              <div className="progress-daily-metrics">
                <div>
                  <BookOpen size={16} />
                  <span>{day.pages} pages</span>
                </div>

                <div>
                  <Clock size={16} />
                  <span>{formatDuration(day.duration)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}

export default Progress;
