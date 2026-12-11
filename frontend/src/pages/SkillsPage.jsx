import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorText } from '../lib/api';
import useApi from '../lib/useApi';
import { addDays, duration, plural, today } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useStudy } from '../context/StudyContext';
import { Field, LoadState } from '../components/Form';

const LEVELS = ['Not started', 'Basic', 'Good', 'Strong'];

function Pips({ level, required }) {
  return (
    <span className="pips" role="img" aria-label={`${LEVELS[level]}; the role needs ${LEVELS[required]}`}>
      {[1, 2, 3].map((n) => <i key={n} className={n <= level ? 'have' : n <= required ? 'need' : ''} />)}
    </span>
  );
}

function evidence(a) {
  const parts = [];
  if (a.completedTopics.length) parts.push(plural(a.completedTopics.length, 'topic done', 'topics done'));
  if (a.minutesStudied) parts.push(`${duration(a.minutesStudied)} logged`);
  return parts.join(', ') || 'Nothing logged yet';
}

export default function SkillsPage() {
  const { user, updateProfile } = useAuth();
  const { putRoadmap } = useStudy();
  const navigate = useNavigate();
  const roles = useApi('/skills/roles');
  const [role, setRole] = useState('');
  const [hours, setHours] = useState(10);
  const [weeks, setWeeks] = useState(12);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (role || !roles.data) return;
    const mine = roles.data.find((r) => r.name === user.targetCareerRole);
    setRole((mine || roles.data[0]).name);
  }, [roles.data, role, user.targetCareerRole]);

  if (!roles.data || !role) return <LoadState error={roles.error} onRetry={roles.reload} />;

  const num = (set, max) => (e) => set(Math.min(max, Math.max(1, Number(e.target.value) || 1)));

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Skill gap</h1>
          <p className="lede">What a role asks for, against what you have finished and logged.</p>
        </div>
      </header>
      <div className="skill-form">
        <Field label="Role">
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            {roles.data.map((r) => <option key={r.name}>{r.name}</option>)}
          </select>
        </Field>
        <Field label="Hours a week"><input type="number" min="1" max="80" value={hours} onChange={num(setHours, 80)} /></Field>
        <Field label="Weeks"><input type="number" min="1" max="104" value={weeks} onChange={num(setWeeks, 104)} /></Field>
        {role !== user.targetCareerRole && (
          <button
            className="text-btn"
            onClick={() => updateProfile({ name: user.name, targetCareerRole: role }).then(() => toast('Saved as your target role'), (e) => toast.error(errorText(e)))}
          >
            Make this my target role
          </button>
        )}
      </div>
      <Gap role={role} hours={hours} weeks={weeks} busy={busy} onBuild={build} />
    </>
  );

  async function build(analysis) {
    setBusy(true);
    try {
      const byName = Object.fromEntries(analysis.skills.map((a) => [a.skill, a]));
      const { data } = await api.post('/roadmaps', {
        title: `${analysis.role} plan`,
        description: `${hours} hours a week for ${plural(weeks, 'week')}.`,
        targetDate: addDays(today(), weeks * 7),
        subjects: analysis.plan.steps.map((step) => ({
          title: step.skill,
          topics: byName[step.skill].suggestedTopics.map((title, i) => ({
            // The skill's name in each title is how the topic counts towards that skill later.
            title: `${step.skill}: ${title}`,
            targetDate: addDays(today(), step.lastWeek * 7),
            resources: i === 0 ? byName[step.skill].resources.map((r) => ({ ...r, type: 'DOCUMENTATION' })) : [],
          })),
        })),
      });
      putRoadmap(data);
      navigate(`/roadmaps/${data.id}`);
    } catch (err) {
      toast.error(errorText(err));
      setBusy(false);
    }
  }
}

function Gap({ role, hours, weeks, busy, onBuild }) {
  const { data, error, reload } = useApi(`/skills/gap?role=${encodeURIComponent(role)}&hoursPerWeek=${hours}&weeks=${weeks}`);
  if (!data) return <LoadState error={error} onRetry={reload} />;
  const { skills, plan } = data;
  const ready = skills.filter((a) => a.gap === 0).length;

  return (
    <>
      <section>
        <header className="section-head">
          <h2>{ready === skills.length ? 'You meet every requirement' : `${ready} of ${skills.length} skills ready`}</h2>
        </header>
        <ul className="rows skills">
          {skills.map((a) => (
            <li key={a.skill}>
              <div className="grow">
                <span>{a.skill}</span>
                <small title={a.completedTopics.join('\n')}>{evidence(a)}</small>
              </div>
              <Pips level={a.level} required={a.required} />
              <span className="need-text">{a.gap === 0 ? 'Ready' : `Target: ${LEVELS[a.required].toLowerCase()}`}</span>
              <span className="muted hours">{a.gap > 0 && `about ${a.hoursToClose}h`}</span>
            </li>
          ))}
        </ul>
        <p className="muted note">A finished topic that names a skill counts as one step, as do four hours of study on it. A topic in progress counts as half.</p>
      </section>

      {plan.steps.length > 0 && (
        <section>
          <header className="section-head">
            <h2>Your {plural(weeks, 'week')}</h2>
            <button className="btn" disabled={busy} onClick={() => onBuild(data)}>Make this a roadmap</button>
          </header>
          {plan.shortfallHours > 0 && (
            <p className="callout">
              Closing every gap takes about {plan.hoursNeeded} hours and you have {plan.hoursAvailable}.
              {plan.unscheduled.length > 0 && ` Left out: ${plan.unscheduled.join(', ')}.`}
            </p>
          )}
          <ul className="gantt">
            {plan.steps.map((p) => (
              <li key={p.skill}>
                <span>{p.skill}</span>
                <div><i style={{ left: `${((p.firstWeek - 1) / weeks) * 100}%`, width: `${((p.lastWeek - p.firstWeek + 1) / weeks) * 100}%` }} /></div>
                <b>{p.firstWeek === p.lastWeek ? `Week ${p.firstWeek}` : `Weeks ${p.firstWeek} to ${p.lastWeek}`}</b>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
