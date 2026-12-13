import { Routes, Route, NavLink } from 'react-router-dom';
import Home from './pages/Home.jsx';
import NewTask from './pages/NewTask.jsx';
import Generate from './pages/Generate.jsx';
import Logs from './pages/Logs.jsx';
import Review from './pages/Review.jsx';
import Report from './pages/VerifiedReport.jsx';

const navItems = [
  { to: '/', label: 'Overview', end: true },
  { to: '/new', label: 'New Task' },
  { to: '/generate', label: 'Generate' },
  { to: '/logs', label: 'Logs' },
  { to: '/review', label: 'Review' },
  { to: '/report', label: 'Reports' },
];

export default function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <NavLink to="/" className="brand">
          <span className="brand-mark">A</span>
          <span>AGNES<span className="brand-light"> / CHIP VERIFIER</span></span>
        </NavLink>
        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="header-status"><span className="status-dot" /> SYSTEM READY</div>
      </header>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/new" element={<NewTask />} />
        <Route path="/generate" element={<Generate />} />
        <Route path="/logs" element={<Logs />} />
        <Route path="/review" element={<Review />} />
        <Route path="/report" element={<Report />} />
      </Routes>
    </div>
  );
}
