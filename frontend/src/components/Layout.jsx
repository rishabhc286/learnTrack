import { Link, NavLink } from 'react-router-dom';
import { DEMO } from '../lib/demo';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from './Dialog';
import TimerControl from './TimerControl';

/** Demo build only. */
function DemoNotice() {
  const confirm = useConfirm();
  async function restart() {
    if (!(await confirm('Start the demo again?', 'Everything you changed goes back to the sample data.', 'Start again'))) return;
    (await import('../demo/server.js')).reset();
    window.location.assign('/');
  }
  return (
    <p className="demo-notice">
      <span><strong>Demo, sample data.</strong> Anything you change is saved in this browser only.</span>
      <button className="text-btn" onClick={restart}>Start again</button>
    </p>
  );
}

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
          {!DEMO && <NavLink to="/profile" className="me" aria-label={`Profile, ${user.name}`} title={user.name}>
            {user.name.trim()[0].toUpperCase()}
          </NavLink>}
        </div>
      </header>
      {DEMO && <DemoNotice />}
      <main id="main">{children}</main>
    </>
  );
}
