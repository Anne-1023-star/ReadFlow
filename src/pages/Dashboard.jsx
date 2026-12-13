
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { openDB } from 'idb';

import {
  BookOpen,
  BookCheck,
  Clock,
  FileText,
  Target,
  TrendingUp,
  Library,
  NotebookPen,
  BarChart3,
  CalendarDays,
  ArrowRight,
  BookMarked,
  Sparkles
} from 'lucide-react';

const dbPromise = openDB('ReadFlowDB', 2);

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours > 0) {
    return `${hours} hr ${minutes} min`;
  }

  return `${minutes} min`;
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

function Dashboard() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadBooks() {
      try {
        const db = await dbPromise;
        const savedBooks = await db.getAll('books');
        setBooks(savedBooks);
      } catch (error) {
        console.error('Unable to load dashboard:', error);
      } finally {
        setLoading(false);
      }
    }

    loadBooks();
  }, []);

  if (loading) {
    return (
      <div className="dashboard">
        <p>Loading your reading dashboard...</p>
      </div>
    );
  }

  // Basic statistics
  const totalBooks = books.length;

  const completedBooks = books.filter(
    book => book.status === 'Completed'
  ).length;

  const pagesRead = books.reduce(
    (sum, book) =>
      sum + Math.min(
        Number(book.currentPage || 0),
        Number(book.pages || 0)
      ),
    0
  );

  const currentlyReading = books.filter(
    book => book.status === 'Currently Reading'
  ).length;

  // Reading sessions
  const readingSessions = books
    .flatMap(book =>
      (book.sessions || []).map(session => ({
        ...session,
        bookTitle: book.title,
        bookId: book.id
      }))
    )
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const totalReadingSeconds = readingSessions.reduce(
    (sum, session) =>
      sum + Number(session.durationSeconds || 0),
    0
  );

  // Reading goals
  const dailyGoal = Math.max(
    1,
    Number(localStorage.getItem('dailyGoal')) || 20
  );

  const weeklyGoal = Math.max(
    1,
    Number(localStorage.getItem('weeklyGoal')) || 100
  );

  const today = getDateKey(new Date());

  const monday = new Date();
  monday.setHours(0, 0, 0, 0);

  const day = monday.getDay();

  monday.setDate(
    monday.getDate() + (day === 0 ? -6 : 1 - day)
  );

  const weekStart = getDateKey(monday);

  let dailyPages = 0;
  let weeklyPages = 0;

  books.forEach(book => {
    (book.sessions || []).forEach(session => {
      const count = new Set(
        session.pagesVisited || []
      ).size;

      if (session.date === today) {
        dailyPages += count;
      }

      if (
        session.date >= weekStart &&
        session.date <= today
      ) {
        weeklyPages += count;
      }
    });
  });

  const dailyPercentage = Math.min(
    100,
    Math.round((dailyPages / dailyGoal) * 100)
  );

  const weeklyPercentage = Math.min(
    100,
    Math.round((weeklyPages / weeklyGoal) * 100)
  );

  // Recently read books
  const recentlyReadBooks = books
    .filter(book => book.sessions && book.sessions.length > 0)
    .sort((a, b) => {
      const latestA = Math.max(
        ...a.sessions.map(session => session.updatedAt || 0)
      );

      const latestB = Math.max(
        ...b.sessions.map(session => session.updatedAt || 0)
      );

      return latestB - latestA;
    })
    .slice(0, 3);

  // Statistics cards
  const stats = [
    {
      title: 'Total Books',
      value: totalBooks,
      icon: BookOpen,
      color: 'blue',
      description: 'Books in your library'
    },
    {
      title: 'Completed',
      value: completedBooks,
      icon: BookCheck,
      color: 'green',
      description: 'Books finished'
    },
    {
      title: 'Pages Read',
      value: pagesRead,
      icon: FileText,
      color: 'purple',
      description: 'Pages explored'
    },
    {
      title: 'Currently Reading',
      value: currentlyReading,
      icon: Clock,
      color: 'orange',
      description: 'Books in progress'
    },
    {
      title: 'Reading Sessions',
      value: readingSessions.length,
      icon: CalendarDays,
      color: 'pink',
      description: 'Sessions recorded'
    },
    {
      title: 'Reading Time',
      value: formatDuration(totalReadingSeconds),
      icon: TrendingUp,
      color: 'teal',
      description: 'Estimated reading time'
    }
  ];

  // Quick access items
  const quickLinks = [
    {
      title: 'My Library',
      description: 'Manage your personal books',
      icon: Library,
      path: '/library'
    },
    {
      title: 'Knowledge Notebook',
      description: 'Explore your saved notes',
      icon: NotebookPen,
      path: '/notebook'
    },
    {
      title: 'Reading Goals',
      description: 'Track your reading targets',
      icon: Target,
      path: '/goals'
    },
    {
      title: 'Analytics',
      description: 'Explore your reading insights',
      icon: BarChart3,
      path: '/analytics'
    }
  ];

  return (
    <div className="dashboard">

      {/* Dashboard Heading */}
      <div className="dashboard-heading">
        <div>
          <p className="dashboard-eyebrow">
            YOUR PERSONAL READING SPACE
          </p>

          <h2>Dashboard</h2>

          <p className="subtitle">
            Track your reading journey in one place.
          </p>
        </div>

        <div className="dashboard-date">
          <CalendarDays size={17} />
          {new Date().toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
          })}
        </div>
      </div>

      {/* Welcome Section */}
      <div className="dashboard-welcome">
        <div className="welcome-content">
          <span className="welcome-label">
            <Sparkles size={15} />
            KEEP LEARNING
          </span>

          <h2>
            Every page takes you
            <br />
            one step further.
          </h2>

          <p>
            Make time for reading, discover new ideas
            and keep building your knowledge.
          </p>

          <Link to="/library" className="welcome-action">
            Explore My Library
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="welcome-illustration">
          <BookOpen size={105} strokeWidth={1.2} />
          <span className="welcome-decoration decoration-one">
            ✦
          </span>
          <span className="welcome-decoration decoration-two">
            ✧
          </span>
        </div>
      </div>

      {/* Statistics */}
      <section className="dashboard-section">

        <div className="dashboard-section-heading">
          <div>
            <h3>Your Reading Overview</h3>
            <p>A quick look at your reading progress.</p>
          </div>
        </div>

        <div className="dashboard-stats-grid">
          {stats.map(item => {
            const Icon = item.icon;

            return (
              <div
                className="dashboard-stat-card"
                key={item.title}
              >
                <div className={`dashboard-stat-icon ${item.color}`}>
                  <Icon size={22} />
                </div>

                <div>
                  <p>{item.title}</p>
                  <h3>{item.value}</h3>
                  <span>{item.description}</span>
                </div>
              </div>
            );
          })}
        </div>

      </section>

      {/* Reading Goals */}
      <section className="dashboard-section">

        <div className="dashboard-section-heading">
          <div>
            <h3>My Reading Goals</h3>
            <p>Small daily steps create big achievements.</p>
          </div>

          <Link to="/goals" className="dashboard-text-link">
            View Goals <ArrowRight size={16} />
          </Link>
        </div>

        <div className="dashboard-goals-grid">

          <div className="dashboard-goal-card">
            <div className="goal-card-heading">
              <div className="goal-icon daily-goal-icon">
                <Target size={22} />
              </div>

              <span>DAILY TARGET</span>
            </div>

            <h3>
              {dailyPages}
              <span> / {dailyGoal} pages</span>
            </h3>

            <div className="goal-progress-track">
              <div
                className="goal-progress-fill daily-fill"
                style={{ width: `${dailyPercentage}%` }}
              />
            </div>

            <div className="goal-footer">
              <span>{dailyPercentage}% completed</span>

              <span>
                {Math.max(0, dailyGoal - dailyPages)} pages left
              </span>
            </div>
          </div>

          <div className="dashboard-goal-card">
            <div className="goal-card-heading">
              <div className="goal-icon weekly-goal-icon">
                <TrendingUp size={22} />
              </div>

              <span>WEEKLY TARGET</span>
            </div>

            <h3>
              {weeklyPages}
              <span> / {weeklyGoal} pages</span>
            </h3>

            <div className="goal-progress-track">
              <div
                className="goal-progress-fill weekly-fill"
                style={{ width: `${weeklyPercentage}%` }}
              />
            </div>

            <div className="goal-footer">
              <span>{weeklyPercentage}% completed</span>

              <span>
                {Math.max(0, weeklyGoal - weeklyPages)} pages left
              </span>
            </div>
          </div>

        </div>
      </section>

      {/* Recently Read Books */}
      <section className="dashboard-section">

        <div className="dashboard-section-heading">
          <div>
            <h3>Recently Read Books</h3>
            <p>Continue where you left off.</p>
          </div>

          <Link to="/library" className="dashboard-text-link">
            View Library <ArrowRight size={16} />
          </Link>
        </div>

        {recentlyReadBooks.length === 0 ? (
          <div className="dashboard-empty-state">
            <BookOpen size={35} />

            <h4>Your reading journey starts here!</h4>

            <p>
              Open your library and start reading your first book.
            </p>

            <Link to="/library">
              Go to My Library <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="dashboard-recent-grid">

            {recentlyReadBooks.map(book => {
              const percentage = book.pages > 0
                ? Math.min(
                    100,
                    Math.round(
                      (book.currentPage / book.pages) * 100
                    )
                  )
                : 0;

              return (
                <div
                  className="dashboard-recent-card"
                  key={book.id}
                >
                  <div className="recent-book-icon">
                    <BookMarked size={28} />
                  </div>

                  <div className="recent-book-info">
                    <h4>{book.title}</h4>
                    <p>By {book.author}</p>

                    <div className="recent-book-progress">
                      <div className="goal-progress-track">
                        <div
                          className="goal-progress-fill daily-fill"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>

                      <span>{percentage}%</span>
                    </div>

                    <small>
                      Page {book.currentPage || 1} of {book.pages}
                    </small>
                  </div>

                  <Link
                    to={`/reader/${book.id}`}
                    className="recent-continue-button"
                  >
                    Continue Reading
                    <ArrowRight size={16} />
                  </Link>
                </div>
              );
            })}

          </div>
        )}

      </section>

      {/* Recent Reading Activity */}
      <section className="dashboard-section">

        <div className="dashboard-section-heading">
          <div>
            <h3>Recent Reading Activity</h3>
            <p>Your latest reading sessions.</p>
          </div>

          <Link to="/progress" className="dashboard-text-link">
            View Progress <ArrowRight size={16} />
          </Link>
        </div>

        {readingSessions.length === 0 ? (
          <div className="dashboard-empty-state">
            <CalendarDays size={35} />

            <h4>No reading activity yet</h4>

            <p>
              Your reading sessions will appear here.
            </p>
          </div>
        ) : (
          <div className="dashboard-activity-list">

            {readingSessions.slice(0, 5).map(session => (
              <div
                className="dashboard-activity-item"
                key={`${session.bookId}-${session.id}`}
              >
                <div className="activity-book-icon">
                  <BookOpen size={20} />
                </div>

                <div className="activity-book-details">
                  <h4>{session.bookTitle}</h4>
                  <span>{formatDate(session.date)}</span>
                </div>

                <div className="activity-detail">
                  <FileText size={16} />
                  <span>
                    {new Set(session.pagesVisited || []).size} pages
                  </span>
                </div>

                <div className="activity-detail">
                  <Clock size={16} />
                  <span>
                    {formatDuration(
                      Number(session.durationSeconds || 0)
                    )}
                  </span>
                </div>
              </div>
            ))}

          </div>
        )}

      </section>

      {/* Quick Access */}
      <section className="dashboard-section">

        <div className="dashboard-section-heading">
          <div>
            <h3>Quick Access</h3>
            <p>Navigate to your favourite sections.</p>
          </div>
        </div>

        <div className="dashboard-quick-grid">

          {quickLinks.map(item => {
            const Icon = item.icon;

            return (
              <Link
                to={item.path}
                className="dashboard-quick-card"
                key={item.title}
              >
                <div className="quick-card-icon">
                  <Icon size={23} />
                </div>

                <div>
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                </div>

                <ArrowRight
                  size={18}
                  className="quick-card-arrow"
                />
              </Link>
            );
          })}

        </div>

      </section>

    </div>
  );
}

export default Dashboard;
