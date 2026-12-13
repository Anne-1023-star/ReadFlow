import MyLibrary from './pages/MyLibrary';
import Analytics from './pages/Analytics';
import Goals from './pages/Goals';
import Notebook from './pages/Notebook';

import Reader from './pages/Reader';
import ReaderLibrary from './pages/ReaderLibrary';
import Progress from './pages/Progress';

import { Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';

function App() {
  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        <Navbar />

        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/library" element={<MyLibrary />} />
          <Route path="/reader" element={<ReaderLibrary />} />
          <Route path="/reader/:bookId" element={<Reader />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="/notebook" element={<Notebook />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/analytics" element={<Analytics />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
