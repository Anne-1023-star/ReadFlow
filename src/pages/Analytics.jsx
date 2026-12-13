
import { useEffect, useState } from 'react';
import { openDB } from 'idb';

import {
  BookOpen,
  BookCheck,
  FileText,
  TrendingUp,
  Clock,
  CalendarDays,
  Award,
  BarChart3,
  Library,
  Trophy
} from 'lucide-react';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer
} from 'recharts';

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

function Analytics() {
  const [books, setBooks] = useState([]);

  useEffect(() => {
    async function loadBooks() {
      try {
        const db = await dbPromise;
        const savedBooks = await db.getAll('books');
        setBooks(savedBooks);
      } catch (error) {
        console.error('Unable to load analytics:', error);
      }
    }

    loadBooks();
  }, []);

  // Basic book statistics
  const totalBooks = books.length;

  const completedBooks = books.filter(
    book => book.status === 'Completed'
  ).length;

  const totalPages = books.reduce(
    (sum, book) => sum + Number(book.pages || 0),
    0
  );

  const pagesRead = books.reduce(
    (sum, book) => sum + Math.min(
      Number(book.currentPage || 0),
      Number(book.pages || 0)
    ),
    0
  );

  const progress = totalPages > 0
    ? Math.round((pagesRead / totalPages) * 100)
    : 0;

  // Book-wise chart
  const chartData = books.map(book => ({
    name: (book.title || 'Untitled').length > 12
      ? book.title.substring(0, 12) + '...'
      : book.title || 'Untitled',
    pages: Math.min(
      Number(book.currentPage || 0),
      Number(book.pages || 0)
    )
  }));

  // Collect reading sessions
  const readingSessions = books.flatMap(book =>
    (book.sessions || []).map(session => ({
      ...session,
      bookTitle: book.title || 'Untitled'
    }))
  );

  // Total reading time
  const totalReadingSeconds = readingSessions.reduce(
    (sum, session) =>
      sum + Number(session.durationSeconds || 0),
    0
  );

  const totalSessions = readingSessions.length;

  // Most-read book
  const bookReadingData = {};

  readingSessions.forEach(session => {
    const pageCount = new Set(
      session.pagesVisited || []
    ).size;

    bookReadingData[session.bookTitle] =
      (bookReadingData[session.bookTitle] || 0) + pageCount;
  });

  const mostReadBook = Object.entries(bookReadingData)
    .sort((a, b) => b[1] - a[1])[0];

  // Weekly activity: Monday to Sunday
  const today = new Date();
  const monday = new Date(today);
  monday.setHours(0, 0, 0, 0);

  const day = monday.getDay();

  monday.setDate(
    monday.getDate() + (day === 0 ? -6 : 1 - day)
  );

  const weeklyData = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);

    const dateKey = getDateKey(date);

    const pages = readingSessions.reduce((sum, session) => {
      if (session.date === dateKey) {
        return sum + new Set(session.pagesVisited || []).size;
      }

      return sum;
    }, 0);

    return {
      day: date.toLocaleDateString('en-IN', {
        weekday: 'short'
      }),
      pages
    };
  });

  // Monthly activity
  const year = today.getFullYear();
  const month = today.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthlyData = Array.from(
    { length: daysInMonth },
    (_, index) => {
      const date = new Date(year, month, index + 1);
      const dateKey = getDateKey(date);

      const pages = readingSessions.reduce((sum, session) => {
        if (session.date === dateKey) {
          return sum + new Set(session.pagesVisited || []).size;
        }

        return sum;
      }, 0);

      return {
        day: String(index + 1),
        pages
      };
    }
  );

  const stats = [
    {
      title: 'Total Books',
      value: totalBooks,
      icon: BookOpen,
      color: 'analytics-blue'
    },
    {
      title: 'Completed Books',
      value: completedBooks,
      icon: BookCheck,
      color: 'analytics-green'
    },
    {
      title: 'Pages Read',
      value: pagesRead,
      icon: FileText,
      color: 'analytics-purple'
    },
    {
      title: 'Overall Progress',
      value: `${progress}%`,
      icon: TrendingUp,
      color: 'analytics-orange'
    },
    {
      title: 'Reading Sessions',
      value: totalSessions,
      icon: CalendarDays,
      color: 'analytics-pink'
    },
    {
      title: 'Reading Time',
      value: formatDuration(totalReadingSeconds),
      icon: Clock,
      color: 'analytics-teal'
    }
  ];

  return (
    <div className="analytics-page">

      {/* Page Header */}
      <div className="analytics-heading">
        <div>
          <p className="analytics-eyebrow">YOUR READING INSIGHTS</p>
          <h2>Reading Analytics</h2>
          <p>
            Understand your reading habits and celebrate your progress.
          </p>
        </div>

        <div className="analytics-heading-icon">
          <BarChart3 size={30} />
        </div>
      </div>

      {/* Statistics */}
      <div className="analytics-stats-grid">
        {stats.map(item => {
          const Icon = item.icon;

          return (
            <div className="analytics-stat-card" key={item.title}>
              <div className={`analytics-stat-icon ${item.color}`}>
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

      {/* Book-wise Chart */}
      <div className="analytics-chart-card">
        <div className="analytics-card-heading">
          <div>
            <h3>Book-wise Reading Activity</h3>
            <p>Pages read in each book.</p>
          </div>

          <div className="analytics-card-icon">
            <Library size={20} />
          </div>
        </div>

        {books.length === 0 ? (
          <div className="analytics-empty">
            <BookOpen size={30} />
            <p>Upload books to view your reading analytics.</p>
          </div>
        ) : (
          <div className="analytics-chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 15, left: 0, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#edf0f5"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#8990a0', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#8990a0', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Bar
                  dataKey="pages"
                  name="Pages Read"
                  fill="#6477b2"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={45}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Weekly and Monthly Charts */}
      <div className="analytics-activity-grid">

        <div className="analytics-chart-card">
          <div className="analytics-card-heading">
            <div>
              <h3>Weekly Activity</h3>
              <p>Pages visited each day this week.</p>
            </div>

            <div className="analytics-card-icon green-chart-icon">
              <CalendarDays size={19} />
            </div>
          </div>

          <div className="analytics-chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklyData}
                margin={{ top: 10, right: 5, left: -15, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#edf0f5"
                />
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#8990a0', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#8990a0', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Bar
                  dataKey="pages"
                  name="Pages Visited"
                  fill="#55a17b"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={35}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="analytics-chart-card">
          <div className="analytics-card-heading">
            <div>
              <h3>Monthly Activity</h3>
              <p>Pages visited each day this month.</p>
            </div>

            <div className="analytics-card-icon orange-chart-icon">
              <TrendingUp size={19} />
            </div>
          </div>

          <div className="analytics-chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyData}
                margin={{ top: 10, right: 5, left: -15, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#edf0f5"
                />
                <XAxis
                  dataKey="day"
                  interval={Math.max(
                    0,
                    Math.floor(daysInMonth / 10) - 1
                  )}
                  tick={{ fill: '#8990a0', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#8990a0', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Bar
                  dataKey="pages"
                  name="Pages Visited"
                  fill="#d49a52"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Most Read Book */}
      <div className="analytics-most-read">
        <div className="analytics-most-read-icon">
          <Trophy size={25} />
        </div>

        <div className="analytics-most-read-content">
          <p className="analytics-most-read-label">YOUR READING HIGHLIGHT</p>
          <h3>Most Read Book</h3>

          {mostReadBook ? (
            <>
              <h4>{mostReadBook[0]}</h4>
              <p>
                {mostReadBook[1]} recorded page visits
              </p>
            </>
          ) : (
            <p>No reading activity recorded yet.</p>
          )}
        </div>

        <Award
          className="analytics-most-read-decoration"
          size={55}
        />
      </div>

      {/* Book-wise Details */}
      <div className="analytics-details-section">
        <div className="analytics-details-heading">
          <div>
            <h3>Book-wise Progress</h3>
            <p>Check the progress of every book in your library.</p>
          </div>

          <div className="analytics-card-icon">
            <BookOpen size={20} />
          </div>
        </div>

        {books.length === 0 ? (
          <div className="analytics-empty">
            <Library size={30} />
            <p>Your book progress will appear here.</p>
          </div>
        ) : (
          <div className="analytics-book-list">
            {books.map(book => {
              const read = Math.min(
                Number(book.currentPage || 0),
                Number(book.pages || 0)
              );

              const total = Number(book.pages || 0);

              const percent = total > 0
                ? Math.round((read / total) * 100)
                : 0;

              return (
                <div className="analytics-book-item" key={book.id}>

                  <div className="analytics-book-top">
                    <div className="analytics-book-icon">
                      <BookOpen size={19} />
                    </div>

                    <div className="analytics-book-info">
                      <h4>{book.title}</h4>
                      <p>
                        {read} / {total} pages read
                      </p>
                    </div>

                    <div className="analytics-book-percentage">
                      {percent}%
                    </div>
                  </div>

                  <div className="analytics-book-track">
                    <div
                      className="analytics-book-fill"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <div className="analytics-book-bottom">
                    <span>{book.status || 'Not Started'}</span>
                    <span>{Math.max(0, total - read)} pages remaining</span>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Motivation */}
      <div className="analytics-motivation">
        <div className="analytics-motivation-icon">
          <TrendingUp size={23} />
        </div>

        <div>
          <h4>Your reading journey is your achievement.</h4>
          <p>
            Every book completed and every page explored is a step forward.
            Keep learning and growing!
          </p>
        </div>
      </div>

    </div>
  );
}

export default Analytics;
