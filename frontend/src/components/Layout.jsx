import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TimerControl from './TimerControl';

const PAGES = [
  ['/', 'Today'],
  ['/roadmaps', 'Roadmaps'],
  ['/log', 'Study log'],
  ['/goals', 'Goals'],
  ['/progress', 'Progress'],
  ['/skills', 'Skill gap'],
];

export default function Layout({ children }) {
  const { user } = useAuth();
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <div className="top-in">
          <Link to="/" className="wordmark">LearnTrack</Link>
          <nav aria-label="Main">
            {PAGES.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>
            ))}
          </nav>
          <TimerControl />
          <NavLink to="/profile" className="me" aria-label={`Profile, ${user.name}`} title={user.name}>
            {user.name.trim()[0].toUpperCase()}
          </NavLink>
        </div>
      </header>
      <main id="main">{children}</main>
    </>
  );
}
