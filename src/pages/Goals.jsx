
import { useEffect, useState } from 'react';
import { openDB } from 'idb';

import {
  Target,
  CalendarDays,
  Save,
  BookOpen,
  CheckCircle,
  TrendingUp,
  Flame,
  Award,
  Flag
} from 'lucide-react';

const dbPromise = openDB('ReadFlowDB', 2);

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function Goals() {
  const [dailyGoal, setDailyGoal] = useState(
    Number(localStorage.getItem('dailyGoal')) || 20
  );

  const [weeklyGoal, setWeeklyGoal] = useState(
    Number(localStorage.getItem('weeklyGoal')) || 100
  );

  const [saved, setSaved] = useState(false);
  const [books, setBooks] = useState([]);

  useEffect(() => {
    async function loadActivity() {
      try {
        const db = await dbPromise;
        const savedBooks = await db.getAll('books');
        setBooks(savedBooks);
      } catch (error) {
        console.error('Unable to load reading activity:', error);
      }
    }

    loadActivity();
  }, []);

  function saveGoals(e) {
    e.preventDefault();

    if (
      Number(dailyGoal) < 1 ||
      Number(weeklyGoal) < 1
    ) {
      alert('Please enter valid reading goals.');
      return;
    }

    localStorage.setItem('dailyGoal', dailyGoal);
    localStorage.setItem('weeklyGoal', weeklyGoal);

    setSaved(true);
    alert('Reading goals saved successfully!');
  }

  // Today's date
  const today = getDateKey(new Date());

  // Monday of the current week
  const monday = new Date();
  monday.setHours(0, 0, 0, 0);

  const day = monday.getDay();
  const difference = day === 0 ? -6 : 1 - day;
  monday.setDate(monday.getDate() + difference);

  const weekStart = getDateKey(monday);

  // Calculate daily and weekly reading activity
  let dailyPages = 0;
  let weeklyPages = 0;

  books.forEach(book => {
    (book.sessions || []).forEach(session => {
      const pageCount = new Set(
        session.pagesVisited || []
      ).size;

      if (session.date === today) {
        dailyPages += pageCount;
      }

      if (
        session.date >= weekStart &&
        session.date <= today
      ) {
        weeklyPages += pageCount;
      }
    });
  });

  const dailyPercentage = Math.min(
    100,
    Math.round((dailyPages / Number(dailyGoal)) * 100)
  );

  const weeklyPercentage = Math.min(
    100,
    Math.round((weeklyPages / Number(weeklyGoal)) * 100)
  );

  const dailyRemaining = Math.max(
    0,
    Number(dailyGoal) - dailyPages
  );

  const weeklyRemaining = Math.max(
    0,
    Number(weeklyGoal) - weeklyPages
  );

  const dailyAchieved = dailyRemaining === 0;
  const weeklyAchieved = weeklyRemaining === 0;

  return (
    <div className="goals-page">

      {/* Page Header */}
      <div className="goals-heading">
        <div>
          <p className="goals-eyebrow">BUILD YOUR READING HABIT</p>
          <h2>Reading Goals</h2>
          <p>
            Set meaningful targets and make consistent progress every day.
          </p>
        </div>

        <div className="goals-heading-icon">
          <Target size={30} />
        </div>
      </div>

      {/* Goal Summary */}
      <div className="goals-summary-grid">

        <div className="goals-summary-card">
          <div className="goals-summary-icon daily-goal-color">
            <CalendarDays size={22} />
          </div>
          <div>
            <p>Daily Target</p>
            <h3>{dailyGoal} <span>pages</span></h3>
          </div>
        </div>

        <div className="goals-summary-card">
          <div className="goals-summary-icon weekly-goal-color">
            <Target size={22} />
          </div>
          <div>
            <p>Weekly Target</p>
            <h3>{weeklyGoal} <span>pages</span></h3>
          </div>
        </div>

        <div className="goals-summary-card">
          <div className="goals-summary-icon completed-goal-color">
            <BookOpen size={22} />
          </div>
          <div>
            <p>Pages Read Today</p>
            <h3>{dailyPages} <span>pages</span></h3>
          </div>
        </div>

      </div>

      {/* Set Goals */}
      <div className="goals-settings-card">

        <div className="goals-settings-heading">
          <div className="goals-settings-icon">
            <Flag size={21} />
          </div>

          <div>
            <h3>Set Your Reading Targets</h3>
            <p>Choose how many pages you want to read.</p>
          </div>
        </div>

        <form onSubmit={saveGoals} className="goals-form">

          <div className="goals-input-group">
            <label htmlFor="dailyGoal">
              <CalendarDays size={16} />
              Daily Reading Goal
            </label>

            <div className="goals-input-wrapper">
              <input
                id="dailyGoal"
                type="number"
                min="1"
                value={dailyGoal}
                onChange={e => {
                  setDailyGoal(e.target.value);
                  setSaved(false);
                }}
                required
              />
              <span>Pages / day</span>
            </div>
          </div>

          <div className="goals-input-group">
            <label htmlFor="weeklyGoal">
              <Target size={16} />
              Weekly Reading Goal
            </label>

            <div className="goals-input-wrapper">
              <input
                id="weeklyGoal"
                type="number"
                min="1"
                value={weeklyGoal}
                onChange={e => {
                  setWeeklyGoal(e.target.value);
                  setSaved(false);
                }}
                required
              />
              <span>Pages / week</span>
            </div>
          </div>

          <button type="submit" className="goals-save-button">
            <Save size={17} />
            Save Goals
          </button>

        </form>

        {saved && (
          <p className="goals-saved-message">
            <CheckCircle size={16} />
            Your reading targets have been saved!
          </p>
        )}

      </div>

      {/* Progress Section */}
      <div className="goals-progress-heading">
        <div>
          <h3>Your Goal Progress</h3>
          <p>Track your reading achievements.</p>
        </div>

        <div className="goals-progress-badge">
          <TrendingUp size={16} />
          This Week
        </div>
      </div>

      <div className="goals-progress-grid">

        {/* Daily Progress */}
        <div className="goals-progress-card">

          <div className="goals-progress-card-heading">
            <div className="goals-progress-icon daily-progress-icon">
              <Flame size={22} />
            </div>

            <div>
              <h4>Daily Reading Goal</h4>
              <p>Your progress for today</p>
            </div>
          </div>

          <div className="goals-progress-numbers">
            <h3>
              {dailyPages}
              <span> / {dailyGoal} pages</span>
            </h3>
            <strong>{dailyPercentage}%</strong>
          </div>

          <div className="goals-progress-track">
            <div
              className="goals-progress-fill daily-progress-fill"
              style={{ width: `${dailyPercentage}%` }}
            />
          </div>

          <div className="goals-progress-footer">
            {dailyAchieved ? (
              <p className="goals-achieved">
                <CheckCircle size={16} />
                Daily goal achieved!
              </p>
            ) : (
              <p>{dailyRemaining} more pages to reach your goal.</p>
            )}
          </div>

          {dailyAchieved && (
            <div className="goals-achievement">
              <Award size={19} />
              Great work! Keep your reading habit going.
            </div>
          )}

        </div>

        {/* Weekly Progress */}
        <div className="goals-progress-card">

          <div className="goals-progress-card-heading">
            <div className="goals-progress-icon weekly-progress-icon">
              <TrendingUp size={22} />
            </div>

            <div>
              <h4>Weekly Reading Goal</h4>
              <p>Your progress this week</p>
            </div>
          </div>

          <div className="goals-progress-numbers">
            <h3>
              {weeklyPages}
              <span> / {weeklyGoal} pages</span>
            </h3>
            <strong>{weeklyPercentage}%</strong>
          </div>

          <div className="goals-progress-track">
            <div
              className="goals-progress-fill weekly-progress-fill"
              style={{ width: `${weeklyPercentage}%` }}
            />
          </div>

          <div className="goals-progress-footer">
            {weeklyAchieved ? (
              <p className="goals-achieved">
                <CheckCircle size={16} />
                Weekly goal achieved!
              </p>
            ) : (
              <p>{weeklyRemaining} more pages to reach your goal.</p>
            )}
          </div>

          {weeklyAchieved && (
            <div className="goals-achievement">
              <Award size={19} />
              Wonderful! You've reached your weekly target.
            </div>
          )}

        </div>

      </div>

      {/* Motivation Section */}
      <div className="goals-motivation">
        <div className="goals-motivation-icon">
          <BookOpen size={25} />
        </div>

        <div>
          <h4>Every page brings you closer to your goal.</h4>
          <p>
            Stay consistent, enjoy your reading journey and celebrate
            every small achievement.
          </p>
        </div>
      </div>

    </div>
  );
}

export default Goals;
