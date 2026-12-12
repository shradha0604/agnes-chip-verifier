import { Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home.jsx';
import NewTask from './pages/NewTask.jsx';
import Generate from './pages/Generate.jsx';
import Logs from './pages/Logs.jsx';
import Review from './pages/Review.jsx';
import Report from './pages/VerifiedReport.jsx';

export default function App() {
  return (
    <>
      {/* temporary dev nav; Person 4 can replace with the real layout */}
      <nav style={{ display: 'flex', gap: 12, padding: 12, borderBottom: '1px solid #ddd' }}>
        <Link to="/">Home</Link>
        <Link to="/new">New Task</Link>
        <Link to="/generate">Generate</Link>
        <Link to="/logs">Logs</Link>
        <Link to="/review">Review</Link>
        <Link to="/report">Report</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/new" element={<NewTask />} />
        <Route path="/generate" element={<Generate />} />
        <Route path="/logs" element={<Logs />} />
        <Route path="/review" element={<Review />} />
        <Route path="/report" element={<Report />} />
      </Routes>
    </>
  );
}
