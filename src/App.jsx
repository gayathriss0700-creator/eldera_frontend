import React, { useEffect, useMemo, useState } from 'react';
import './App.css';
import { apiRequest } from './api';
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays,
  Check, CheckCircle2, ChevronDown, ChevronRight, Clock3, Download, FileText, Heart,
  HeartPulse, Home, LifeBuoy, LogOut, Menu, MessageCircle, Pill, Plus, Search,
  Settings, ShieldCheck, Sparkles, Stethoscope, Thermometer, UserRound, Users,
  Watch, X, Droplets, BrainCircuit, Gauge, Phone, Mail, Languages, LockKeyhole,
  CircleHelp, TrendingUp, ClipboardList, UserPlus, Siren
} from 'lucide-react';
import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip,
  XAxis, YAxis
} from 'recharts';

const initialReadings = [
  { day: 'Mon', heart: 72, bp: 118, diastolic: 78, glucose: 104, temp: 36.6 },
  { day: 'Tue', heart: 76, bp: 122, diastolic: 80, glucose: 108, temp: 36.7 },
  { day: 'Wed', heart: 74, bp: 120, diastolic: 78, glucose: 102, temp: 36.5 },
  { day: 'Thu', heart: 81, bp: 128, diastolic: 82, glucose: 112, temp: 36.8 },
  { day: 'Fri', heart: 77, bp: 124, diastolic: 80, glucose: 106, temp: 36.6 },
  { day: 'Sat', heart: 73, bp: 119, diastolic: 79, glucose: 101, temp: 36.5 },
  { day: 'Sun', heart: 72, bp: 120, diastolic: 80, glucose: 98, temp: 36.6 }
];
function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
function readingDateLabel(key) {
  return new Date(`${key}T12:00:00`).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
}
function summarizeTrends(readings) {
  const latest = readings[readings.length - 1];
  const baseline = readings.slice(-8, -1);
  if (!latest || baseline.length === 0) {
    return { classification: 'Not enough data', severity: 'moderate', marker: 50, changes: [] };
  }
  const metrics = [
    { key: 'heart', label: 'Heart rate', unit: 'bpm' },
    { key: 'bp', label: 'Systolic blood pressure', unit: 'mmHg' },
    { key: 'glucose', label: 'Glucose', unit: 'mg/dL' },
    { key: 'temp', label: 'Temperature', unit: '°C' }
  ];
  const changes = metrics.map(metric => {
    const average = baseline.reduce((total, reading) => total + Number(reading[metric.key]), 0) / baseline.length;
    const percent = average ? Math.round(((Number(latest[metric.key]) - average) / average) * 100) : 0;
    return { ...metric, value: latest[metric.key], percent, notable: Math.abs(percent) >= 15 };
  });
  const count = changes.filter(change => change.notable).length;
  const severity = count >= 3 ? 'high' : count > 0 ? 'moderate' : 'low';
  return {
    classification: `${severity[0].toUpperCase()}${severity.slice(1)} attention`,
    severity,
    marker: count >= 3 ? 88 : count > 0 ? 50 : 12,
    changes
  };
}
const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'history', label: 'Health History', icon: Activity },
  { id: 'insights', label: 'AI Health Insights', icon: BrainCircuit },
  { id: 'alerts', label: 'Alerts & Notifications', icon: Bell },
  { id: 'family', label: 'Family Dashboard', icon: Users },
  { id: 'provider', label: 'Provider Dashboard', icon: Stethoscope },
  { id: 'profile', label: 'Profile & Settings', icon: Settings }
];

function Logo({ light = false }) {
  return <div className={`brand ${light ? 'brand-light' : ''}`}><span className="brand-mark"><HeartPulse size={22} strokeWidth={2.4}/></span><span>eldera<small>CARE BEYOND AGE</small></span></div>;
}
function Button({ children, variant = 'primary', ...props }) { return <button className={`btn btn-${variant}`} {...props}>{children}</button>; }
function MetricCard({ icon: Icon, label, value, unit, note, tone = 'blue', trend }) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}><Icon size={20}/></div><div className="metric-copy"><span>{label}</span><div className="metric-value">{value}<small>{unit}</small></div><div className="metric-note">{trend && <span className={trend === 'up' ? 'trend-up' : 'trend-down'}>{trend === 'up' ? <ArrowUpRight size={13}/> : <ArrowDownRight size={13}/>}</span>}{note}</div></div></div>;
}
function SectionTitle({ eyebrow, title, description, action }) { return <div className="section-title"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>; }
function ChartTooltip({ active, payload, label }) { if (!active || !payload?.length) return null; return <div className="chart-tooltip"><b>{label}</b>{payload.map((p) => <div key={p.dataKey}><span style={{ background: p.color }}/> {p.name}: {p.value}</div>)}</div>; }

export default function App() {
  const [page, setPage] = useState('landing');
  const [role, setRole] = useState('Elderly');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [period, setPeriod] = useState('Weekly');
  const [alerts, setAlerts] = useState([]);
  const [readings, setReadings] = useState([]);
  const [profile, setProfile] = useState({ name: 'Eldera User', email: '', phone: '', age: '', contact: '', contactPhone: '' });
  const [form, setForm] = useState({ email: '', password: '', name: '', role: 'Elderly' });
  const [showReadingForm, setShowReadingForm] = useState(false);
  const [newReading, setNewReading] = useState({ heart: '72', systolic: '120', diastolic: '80', glucose: '98', temp: '36.6' });
  const [toast, setToast] = useState('');
  const [query, setQuery] = useState('');
  const [reminders, setReminders] = useState([]);
  const [reminderText, setReminderText] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(''), 2600); };
  const go = (id) => {
    setPage(id);
    setMobileOpen(false);
    if (navItems.some(item => item.id === id)) {
      if (id === 'dashboard') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        window.requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  const saveProfile = async (next) => {
    const result = await apiRequest('/profile', { method: 'PATCH', body: next });
    setProfile(result.user);
    return result.user;
  };
  const markRead = async (id) => {
    try {
      const { alert } = await apiRequest(`/alerts/${id}/read`, { method: 'PATCH' });
      setAlerts(current => current.map(item => item.id === alert.id ? alert : item));
    } catch (error) {
      notify(error.message);
    }
  };
  const clearAlerts = async () => {
    try {
      await apiRequest('/alerts', { method: 'DELETE' });
      setAlerts([]);
      notify('Alert list cleared.');
    } catch (error) {
      notify(error.message);
    }
  };
  const unread = alerts.filter(a => a.status === 'Unread').length;
  const filteredReadings = useMemo(() => {
    const rangeDays = { Daily: 1, Weekly: 7, Monthly: 30 }[period] || 7;
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - rangeDays + 1);
    const cutoffKey = dateKey(cutoff);
    return readings.filter(reading => reading.date >= cutoffKey);
  }, [readings, period]);
  const isWorkspacePage = !['landing', 'login', 'register'].includes(page);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        await apiRequest('/auth/me');
        const workspace = await apiRequest('/bootstrap');
        if (!active) return;
        setRole(workspace.user.role);
        setProfile(workspace.user);
        setReadings(workspace.readings);
        setAlerts(workspace.alerts);
        setReminders(workspace.reminders);
        go(workspace.user.role === 'Family' ? 'family' : workspace.user.role === 'Doctor' ? 'provider' : 'dashboard');
      } catch (error) {
        if (active && error.status !== 401) notify(error.message);
      }
    };
    restoreSession();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isWorkspacePage) return undefined;
    const sections = navItems.map(item => document.getElementById(item.id)).filter(Boolean);
    const observer = new IntersectionObserver(entries => {
      const currentSection = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (currentSection) setPage(currentSection.target.id);
    }, { rootMargin: '-90px 0px -70% 0px' });
    sections.forEach(section => observer.observe(section));
    return () => observer.disconnect();
  }, [isWorkspacePage]);

  const submitAuth = async (e, registering = false) => {
    e.preventDefault();
    if (!form.email || !form.password || (registering && !form.name)) { notify('Please complete all required fields.'); return; }
    setAuthBusy(true);
    try {
      await apiRequest(registering ? '/auth/register' : '/auth/login', {
        method: 'POST',
        body: registering
          ? { name: form.name, email: form.email, password: form.password, role: form.role }
          : { email: form.email, password: form.password, role: form.role }
      });
      const workspace = await apiRequest('/bootstrap');
      setRole(workspace.user.role);
      setProfile(workspace.user);
      setReadings(workspace.readings);
      setAlerts(workspace.alerts);
      setReminders(workspace.reminders);
      setForm(current => ({ ...current, password: '' }));
      go(workspace.user.role === 'Family' ? 'family' : workspace.user.role === 'Doctor' ? 'provider' : 'dashboard');
      notify(registering ? 'Account created successfully.' : 'Welcome to Eldera!');
    } catch (error) {
      notify(error.message);
    } finally {
      setAuthBusy(false);
    }
  };
  const addReading = async (e) => {
    e.preventDefault();
    const values = {
      heart: Number(newReading.heart),
      systolic: Number(newReading.systolic),
      diastolic: Number(newReading.diastolic),
      glucose: Number(newReading.glucose),
      temp: Number(newReading.temp)
    };
    try {
      const { reading } = await apiRequest('/readings', { method: 'POST', body: values });
      setReadings(current => [...current, reading]);
      setShowReadingForm(false);
      try {
        const { alert } = await apiRequest('/alerts', {
          method: 'POST',
          body: {
            type: 'info',
            title: 'New health reading added',
            detail: `Heart rate ${reading.heart} bpm, BP ${reading.bp}/${reading.diastolic} mmHg.`
          }
        });
        setAlerts(current => [alert, ...current]);
      } catch (error) {
        notify(`Reading saved, but its alert could not be created: ${error.message}`);
        return;
      }
      notify('Health reading saved.');
    } catch (error) {
      notify(error.message);
    }
  };
  const addReminder = async (e) => {
    e.preventDefault();
    if (!reminderText.trim()) return;
    try {
      const { reminder } = await apiRequest('/reminders', {
        method: 'POST',
        body: { title: reminderText.trim(), time: 'Custom reminder' }
      });
      setReminders(current => [...current, reminder]);
      setReminderText('');
      notify('Reminder added.');
    } catch (error) {
      notify(error.message);
    }
  };
  const toggleReminder = async (id) => {
    const reminder = reminders.find(item => item.id === id);
    if (!reminder) return;
    try {
      const { reminder: updated } = await apiRequest(`/reminders/${id}`, {
        method: 'PATCH',
        body: { done: !reminder.done }
      });
      setReminders(current => current.map(item => item.id === id ? updated : item));
    } catch (error) {
      notify(error.message);
    }
  };
  const raiseSOS = async () => {
    try {
      const { alert } = await apiRequest('/alerts', {
        method: 'POST',
        body: {
          type: 'warning',
          title: 'SOS demo alert',
          detail: 'A test SOS was raised in this prototype. No emergency contacts or services were contacted.'
        }
      });
      setAlerts(current => [alert, ...current]);
      notify('Demo SOS added to your alerts.');
    } catch (error) {
      notify(error.message);
    }
  };
  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
      setRole('Elderly');
      setProfile({ name: 'Eldera User', email: '', phone: '', age: '', contact: '', contactPhone: '' });
      setReadings([]);
      setAlerts([]);
      setReminders([]);
      setForm({ email: '', password: '', name: '', role: 'Elderly' });
      go('landing');
    } catch (error) {
      notify(error.message);
    }
  };

  if (page === 'landing') return <><Landing go={go}/>{toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}</>;
  if (page === 'login' || page === 'register') return <AuthPage page={page} setPage={setPage} form={form} setForm={setForm} submitAuth={submitAuth} go={go} busy={authBusy} statusMessage={toast}/>;

  const currentNav = navItems.find(n => n.id === page)?.label || 'Dashboard';
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-top"><Logo light/><button className="close-sidebar" onClick={() => setMobileOpen(false)}><X size={20}/></button></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav">{navItems.map(item => <button key={item.id} className={`nav-link ${page === item.id ? 'active' : ''}`} onClick={() => go(item.id)}><item.icon size={18}/><span>{item.label}</span>{item.id === 'alerts' && unread > 0 && <i>{unread}</i>}</button>)}</nav>
      <div className="sidebar-help"><div className="help-icon"><LifeBuoy size={20}/></div><b>Need assistance?</b><p>We're here to help you stay connected.</p><button onClick={() => notify('Support: support@eldera.example')}>Contact support <ArrowRight size={14}/></button></div>
      <button className="logout-link" onClick={logout}><LogOut size={17}/> Log out</button>
    </aside>
    {mobileOpen && <div className="sidebar-scrim" onClick={() => setMobileOpen(false)}/>}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu/></button><div className="breadcrumb">Workspace <ChevronRight size={14}/> <b>{currentNav}</b></div><div className="topbar-actions"><button className="icon-button notification-button" onClick={() => go('alerts')} aria-label="Notifications"><Bell size={19}/>{unread > 0 && <i/>}</button><div className="top-user"><div className="avatar">{(profile.name || 'L')[0]}</div><div><b>{role === 'Doctor' ? 'Dr. Mehta' : role === 'Family' ? 'Arun Kumar' : profile.name}</b><small>{role} account</small></div><ChevronDown size={15}/></div></div></header>
      <div className="page-content">
        <div className="dashboard-note"><ShieldCheck size={17}/><span><b>All your care tools in one place.</b> Scroll through the dashboard or use the sidebar to jump between sections.</span></div>
        <section className="dashboard-section" id="dashboard"><Dashboard profile={profile} readings={readings} alerts={alerts} go={go} onAdd={() => setShowReadingForm(true)} reminders={reminders} onToggleReminder={toggleReminder} reminderText={reminderText} setReminderText={setReminderText} addReminder={addReminder}/></section>
        <section className="dashboard-section" id="history"><HistoryPage readings={filteredReadings} period={period} setPeriod={setPeriod} onDownload={() => notify('Demo report prepared. Connect a report service to export PDF.')}/></section>
        <section className="dashboard-section" id="insights"><InsightsPage readings={readings} go={go}/></section>
        <section className="dashboard-section" id="alerts"><AlertsPage alerts={alerts} markRead={markRead} onClear={clearAlerts} onSOS={raiseSOS} /></section>
        <section className="dashboard-section" id="family"><FamilyPage profile={profile} readings={readings} go={go}/></section>
        <section className="dashboard-section" id="provider"><ProviderPage profile={profile} readings={readings} query={query} setQuery={setQuery} go={go}/></section>
        <section className="dashboard-section" id="profile"><ProfilePage profile={profile} saveProfile={saveProfile} notify={notify}/></section>
      </div>
    </main>
    {showReadingForm && <Modal title="Add health reading" onClose={() => setShowReadingForm(false)}><form className="reading-form" onSubmit={addReading}><div className="form-grid"><label>Heart rate (bpm)<input type="number" min="0" value={newReading.heart} onChange={e => setNewReading({ ...newReading, heart: e.target.value })} required/></label><label>Systolic BP<input type="number" min="0" value={newReading.systolic} onChange={e => setNewReading({ ...newReading, systolic: e.target.value })} required/></label><label>Diastolic BP<input type="number" min="0" value={newReading.diastolic} onChange={e => setNewReading({ ...newReading, diastolic: e.target.value })} required/></label><label>Glucose (mg/dL)<input type="number" min="0" value={newReading.glucose} onChange={e => setNewReading({ ...newReading, glucose: e.target.value })} required/></label><label>Temperature (°C)<input type="number" min="0" step="0.1" value={newReading.temp} onChange={e => setNewReading({ ...newReading, temp: e.target.value })} required/></label></div><p className="form-hint">Enter readings obtained from a suitable measuring device. Eldera does not measure vitals or provide a diagnosis.</p><Button type="submit">Save reading</Button></form></Modal>}
    {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}

function Landing({ go }) {
  return <div className="landing-page"><header className="landing-nav"><Logo/><nav><a href="#features">Features</a><a href="#how">How it works</a><a href="#about">About</a></nav><div className="landing-actions"><button className="text-button" onClick={() => go('login')}>Log in</button><Button onClick={() => go('register')}>Get started <ArrowRight size={16}/></Button></div></header>
    <section className="hero"><div className="hero-copy"><div className="pill-label"><Heart size={14}/> Thoughtful care, powered by technology</div><h1>Care that keeps<br/><span>you connected.</span></h1><p className="hero-description">A simpler way to keep an eye on the health and wellbeing of the people who matter most. Track readings, understand trends and stay connected with caregivers.</p><div className="hero-buttons"><Button onClick={() => go('register')}>Explore Eldera <ArrowRight size={17}/></Button><button className="secondary-button" onClick={() => document.getElementById('how')?.scrollIntoView({behavior:'smooth'})}>See how it works</button></div><div className="hero-proof"><div className="proof-avatars"><span>L</span><span>A</span><span>D</span></div><div><b>Care, together</b><small>For individuals, families and providers</small></div></div></div><div className="hero-visual"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-photo"><img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=700&auto=format&fit=crop&q=85" alt="Smiling older woman"/><div className="photo-caption"><span className="online-dot"/><div><b>You're connected</b><small>Family care circle</small></div></div></div><div className="floating-card pulse-float"><div className="float-icon pink"><HeartPulse size={19}/></div><div><small>Heart rate</small><b>72 <em>bpm</em></b></div><span className="status-dot green-dot"/></div><div className="floating-card insight-float"><div className="float-icon violet"><Sparkles size={18}/></div><div><small>Health insights</small><b>Trends made clearer</b></div></div><div className="hero-plus plus-one">+</div><div className="hero-plus plus-two">+</div></div></section>
    <section className="trust-strip"><div><ShieldCheck/><b>Privacy-minded</b><span>Your information matters</span></div><div><HeartPulse/><b>Health at a glance</b><span>Understand key readings</span></div><div><Users/><b>Care, connected</b><span>Keep family in the loop</span></div></section>
    <section className="landing-section" id="features"><div className="center-heading"><div className="eyebrow">MADE FOR EVERYDAY WELLBEING</div><h2>Everything important,<br/><span>in one caring place.</span></h2><p>Helpful tools designed to make health information easier to follow and share.</p></div><div className="feature-grid"><Feature icon={Activity} title="Health tracking" text="Keep important readings together and review changes over time."/><Feature icon={BrainCircuit} title="AI-assisted insights" text="Explore patterns in sample or entered readings with clear explanations."/><Feature icon={Bell} title="Timely alerts" text="Bring attention to readings that may need a second look."/><Feature icon={Users} title="Family connection" text="Help loved ones stay informed with consent-based sharing."/></div></section>
    <section className="how-section" id="how"><div className="how-copy"><div className="eyebrow">HOW ELDERA WORKS</div><h2>Simple steps.<br/><span>More peace of mind.</span></h2><p>Start with health information, review understandable insights, and keep the right people informed.</p><Button onClick={() => go('register')}>Create your account <ArrowRight size={16}/></Button></div><div className="steps-list"><Step number="01" title="Add health readings" text="Enter readings from your health devices or use demonstration data."/><Step number="02" title="Review health trends" text="See readings in clear cards and easy-to-understand charts."/><Step number="03" title="Stay connected" text="Share updates with trusted family members and care teams."/></div></section>
    <section className="landing-cta" id="about"><div><div className="eyebrow">ELDERA · CARE BEYOND AGE</div><h2>Make every check-in<br/>feel a little easier.</h2><p>Bring health tracking and family connection into one simple experience.</p></div><Button variant="white" onClick={() => go('register')}>Get started <ArrowRight size={16}/></Button></section>
    <footer className="landing-footer"><Logo/><span>© 2026 Eldera. A project prototype for connected elderly care.</span><div><a href="#features">Features</a><a href="#about">About</a><button onClick={() => go('login')}>Sign in</button></div></footer>
  </div>;
}
function Feature({ icon: Icon, title, text }) { return <div className="feature-card"><div className="feature-icon"><Icon size={22}/></div><h3>{title}</h3><p>{text}</p><span className="feature-arrow"><ArrowUpRight size={17}/></span></div>; }
function Step({ number, title, text }) { return <div className="step"><span>{number}</span><div><h3>{title}</h3><p>{text}</p></div><ChevronRight size={18}/></div>; }
function AuthPage({ page, setPage, form, setForm, submitAuth, go, busy, statusMessage }) {
  const registering = page === 'register';
  return <div className="auth-page">
    <div className="auth-left">
      <Logo/>
      <button className="back-home" onClick={() => go('landing')}>← Back to home</button>
      <div className="auth-art">
        <div className="auth-heart"><HeartPulse size={74}/></div>
        <h2>Care is better<br/>when we're <span>connected.</span></h2>
        <p>Health information, helpful insights and the people who care about you — together in one place.</p>
        <div className="auth-mini-stats"><div><b>01</b><small>Track</small></div><div><b>02</b><small>Understand</small></div><div><b>03</b><small>Connect</small></div></div>
      </div>
      <div className="auth-left-foot">ELDERA · CARE BEYOND AGE</div>
    </div>
    <div className="auth-right">
      <div className="auth-card">
        <div className="auth-card-logo"><Logo/></div>
        <div className="eyebrow">WELCOME TO ELDERA</div>
        <h1>{registering ? 'Create your account' : 'Welcome back'}</h1>
        <p className="auth-subtitle">{registering ? 'A more connected way to care starts here.' : 'Sign in to continue to your care dashboard.'}</p>
        <form onSubmit={event => submitAuth(event, registering)}>
          {registering && <label>Full name<div className="input-wrap"><UserRound size={17}/><input placeholder="Enter your name" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} required/></div></label>}
          <label>Email address<div className="input-wrap"><Mail size={17}/><input type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} required/></div></label>
          <label>Password<div className="input-wrap"><LockKeyhole size={17}/><input type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 8 : undefined} placeholder={registering ? 'At least 8 characters' : 'Enter your password'} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} required/></div></label>
          <label>I am a<div className="input-wrap"><Users size={17}/><select value={form.role} onChange={event => setForm({ ...form, role: event.target.value })}><option>Elderly</option><option>Family</option><option>Doctor</option></select><ChevronDown size={15}/></div></label>
          {!registering && <div className="forgot-row"><span>Sign in with your registered account.</span><button type="button" onClick={() => alert('Password reset is not configured yet.')}>Forgot password?</button></div>}
          <Button type="submit" disabled={busy}>{busy ? 'Connecting…' : registering ? 'Create account' : 'Sign in'} <ArrowRight size={16}/></Button>
        </form>
        {statusMessage && <p className="auth-status" role="alert">{statusMessage}</p>}
        <div className="auth-switch">{registering ? 'Already have an account?' : "Don't have an account?"} <button onClick={() => setPage(registering ? 'login' : 'register')}>{registering ? 'Sign in' : 'Create one'}</button></div>
        <div className="auth-security"><ShieldCheck size={15}/> Your account data is stored securely by the Eldera API.</div>
      </div>
    </div>
  </div>;
}
function Dashboard({ profile, readings, alerts, go, onAdd, reminders, onToggleReminder, reminderText, setReminderText, addReminder }) {
  const latest = readings[readings.length - 1];
  const [showReminders, setShowReminders] = useState(false);
  return <>
    <SectionTitle eyebrow="YOUR WELLBEING, AT A GLANCE" title={`Good morning, ${profile.name.split(' ')[0]}!`} description="Here's a quick look at your health information today." action={<Button variant="outline" onClick={onAdd}><Plus size={16}/> Add reading</Button>}/>
    <div className="welcome-banner"><div className="welcome-symbol"><HeartPulse size={24}/></div><div><b>Small steps make a big difference.</b><p>Keep your readings updated and share changes with someone you trust.</p></div><span className="banner-status"><CheckCircle2 size={15}/> Account connected</span></div>
    <div className="metrics-grid">
      <MetricCard icon={HeartPulse} label="Heart rate" value={latest?.heart ?? '--'} unit="bpm" note={latest ? 'Latest recorded reading' : 'No readings yet'} tone="rose"/>
      <MetricCard icon={Gauge} label="Blood pressure" value={latest ? `${latest.bp}/${latest.diastolic}` : '--/--'} unit="mmHg" note={latest ? 'Latest recorded reading' : 'No readings yet'} tone="blue"/>
      <MetricCard icon={Droplets} label="Blood glucose" value={latest?.glucose ?? '--'} unit="mg/dL" note={latest ? 'Latest recorded reading' : 'No readings yet'} tone="violet"/>
      <MetricCard icon={Thermometer} label="Temperature" value={latest?.temp ?? '--'} unit="°C" note={latest ? 'Latest recorded reading' : 'No readings yet'} tone="amber"/>
    </div>
    <div className="dashboard-grid">
      <div className="panel chart-panel"><div className="panel-heading"><div><h3>Health overview</h3><p>Your recent heart rate trend</p></div><button className="small-select" onClick={() => go('history')}>View history <ArrowRight size={14}/></button></div><div className="chart-legend"><span><i className="legend-blue"/> Heart rate</span><span><i className="legend-pink"/> Blood pressure trend</span></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><LineChart data={readings} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f7"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#8a96a9', fontSize: 11 }}/><YAxis axisLine={false} tickLine={false} tick={{ fill: '#8a96a9', fontSize: 11 }}/><Tooltip content={<ChartTooltip/>}/><Line type="monotone" dataKey="heart" name="Heart rate" stroke="#3478db" strokeWidth={2.8} dot={{ r: 3, fill: '#3478db' }}/><Line type="monotone" dataKey="bp" name="Systolic BP" stroke="#e68a9a" strokeWidth={2.4} dot={{ r: 3, fill: '#e68a9a' }}/></LineChart></ResponsiveContainer></div></div>
      <div className="panel status-panel"><div className="panel-heading"><div><h3>Health check-in</h3><p>Based on your recorded readings</p></div><span className={`soft-badge ${latest ? 'green' : 'blue'}`}>{latest ? 'Recorded data' : 'Awaiting data'}</span></div><div className="health-score"><div className="score-ring"><div><b>{latest ? 'Ready' : 'No data'}</b><small>Overview</small></div></div></div><p className="status-description">{latest ? 'Review any concerning reading with a qualified healthcare professional. Eldera does not provide a diagnosis.' : 'Add a health reading to begin tracking trends. Eldera does not measure vitals or provide a diagnosis.'}</p><button className="panel-link" onClick={() => go('insights')}>Explore AI insights <ArrowRight size={15}/></button></div>
    </div>
    <div className="lower-grid">
      <div className="panel"><div className="panel-heading"><div><h3>Recent notifications</h3><p>Stay up to date</p></div><button className="panel-link" onClick={() => go('alerts')}>See all</button></div><div className="mini-alert-list">{alerts.slice(0, 3).map(alert => <div className="mini-alert" key={alert.id}><span className={`alert-symbol ${alert.type}`}><AlertTriangle size={17}/></span><div><b>{alert.title}</b><small>{alert.time}</small></div>{alert.status === 'Unread' && <i className="unread-dot"/>}</div>)}{alerts.length === 0 && <EmptyState text="You're all caught up."/>}</div></div>
      <div className="panel reminder-panel"><div className="panel-heading"><div><h3>Daily reminders</h3><p>Little routines that help</p></div><button className="icon-button pale" onClick={() => setShowReminders(!showReminders)}><Plus size={17}/></button></div>{reminders.slice(0, 3).map(reminder => <label className={`reminder-row ${reminder.done ? 'done' : ''}`} key={reminder.id}><input type="checkbox" checked={reminder.done} onChange={() => onToggleReminder(reminder.id)}/><span><b>{reminder.title}</b><small>{reminder.time}</small></span><Check size={15}/></label>)}{showReminders && <form className="inline-add" onSubmit={addReminder}><input placeholder="Add a reminder" value={reminderText} onChange={event => setReminderText(event.target.value)}/><button><Plus size={16}/></button></form>}</div>
    </div>
  </>;
}
function HistoryPage({ readings, period, setPeriod, onDownload }) {
  return <>
    <SectionTitle eyebrow="UNDERSTAND YOUR PROGRESS" title="Health history" description="Review your recorded readings and see how they change over time." action={<Button variant="outline" onClick={onDownload}><Download size={16}/> Download report</Button>}/>
    <div className="filter-row">
      <div className="filter-tabs">{['Daily', 'Weekly', 'Monthly'].map(value => <button className={period === value ? 'selected' : ''} key={value} onClick={() => setPeriod(value)}>{value}</button>)}</div>
      <span className="data-note"><CalendarDays size={15}/> Account data · {readings.length} readings</span>
    </div>
    <div className="history-grid">
      <HistoryChart title="Heart rate" unit="bpm" data={readings} field="heart" color="#397cdb"/>
      <HistoryChart title="Blood pressure trend" unit="mmHg · systolic" data={readings} field="bp" color="#e38c9d"/>
      <HistoryChart title="Blood glucose" unit="mg/dL" data={readings} field="glucose" color="#8a75d7"/>
      <HistoryChart title="Body temperature" unit="°C" data={readings} field="temp" color="#e5a34d"/>
    </div>
    <div className="panel table-panel">
      <div className="panel-heading"><div><h3>Recorded readings</h3><p>Most recent account entries</p></div><span className="soft-badge blue">{readings.length} entries</span></div>
      {readings.length ? <div className="table-scroll"><table><thead><tr><th>Date</th><th>Heart rate</th><th>Blood pressure</th><th>Glucose</th><th>Temperature</th></tr></thead><tbody>{readings.map((reading, index) => <tr key={`${reading.date}-${index}`}><td><b>{reading.day}</b></td><td>{reading.heart} bpm</td><td>{reading.bp}/{reading.diastolic ?? 80} mmHg</td><td>{reading.glucose} mg/dL</td><td>{reading.temp} °C</td></tr>)}</tbody></table></div> : <EmptyState text={`No readings recorded in the ${period.toLowerCase()} view.`}/>}
    </div>
  </>;
}
function HistoryChart({ title, unit, data, field, color }) { return <div className="panel history-chart"><div className="panel-heading"><div><h3>{title}</h3><p>{unit}</p></div><span className="chart-dot" style={{background:color}}/></div><div className="history-chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data}><defs><linearGradient id={`grad-${field}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity={0.2}/><stop offset="100%" stopColor={color} stopOpacity={0.01}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f7"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill:'#8a96a9',fontSize:10}}/><YAxis hide/><Tooltip content={<ChartTooltip/>}/><Area type="monotone" dataKey={field} name={title} stroke={color} strokeWidth={2.4} fill={`url(#grad-${field})`}/></AreaChart></ResponsiveContainer></div></div>; }
function InsightsPage({ readings, go }) {
  const summary = summarizeTrends(readings);
  const notableChanges = summary.changes.filter(change => change.notable);
  return <>
    <SectionTitle eyebrow="UNDERSTAND THE PATTERNS" title="AI health insights" description="A rule-based summary of your recent recorded readings; it is not a diagnosis." action={<span className="soft-badge violet"><Sparkles size={13}/> AI-assisted demo</span>}/>
    <div className="insight-hero">
      <div className="insight-hero-icon"><BrainCircuit size={31}/></div>
      <div><span className="eyebrow">PERSONALIZED OVERVIEW</span><h2>Your health story, made clearer.</h2><p>This prototype compares the latest recorded reading with recent entries. It does not diagnose medical conditions.</p></div>
      <div className={`risk-pill ${summary.severity}`}><span/>{summary.classification}</div>
    </div>
    <div className="insight-grid">
      <div className="panel risk-panel">
        <div className="panel-heading"><div><h3>Demo trend classification</h3><p>Based on changes from recent sample averages</p></div><span className={`soft-badge ${summary.severity === 'low' ? 'green' : summary.severity === 'high' ? 'red' : 'amber'}`}>{summary.classification}</span></div>
        <div className="risk-meter"><div className="risk-meter-track"><span style={{ left: `${summary.marker}%` }}/></div><div className="risk-meter-labels"><span>Low</span><span>Moderate</span><span>High</span></div></div>
        <h3 className="insight-subtitle">What the demo noticed</h3>
        {summary.changes.length ? summary.changes.map(change => <div className="insight-point" key={change.key}><div><b>{change.label}: {change.value} {change.unit}</b><p>{change.percent > 0 ? '+' : ''}{change.percent}% compared with the recent sample average{change.notable ? ' — review the reading context.' : '.'}</p></div></div>) : <EmptyState text="Add another reading to compare trends."/>}
      </div>
      <div className="panel recommendation-panel">
        <div className="recommendation-art"><div className="recommendation-circle"><Stethoscope size={35}/></div></div>
        <div className="eyebrow">HELPFUL NEXT STEPS</div><h3>{notableChanges.length ? 'Review changes in context.' : 'Keep the conversation going.'}</h3>
        <p>These comparisons use demo rules only. Consider measurement timing, device, and how the person feels when reviewing readings.</p>
        <ul><li>Recheck unusual readings using a suitable device.</li><li>Record the date and context of each measurement.</li><li>Discuss ongoing concerns with a qualified healthcare professional.</li></ul>
        <Button onClick={() => go('history')}>View health history <ArrowRight size={15}/></Button>
      </div>
    </div>
    <div className="disclaimer"><ShieldCheck size={18}/><p><b>Important:</b> This is a frontend demonstration, not a clinically validated prediction model. Trend classifications and suggestions must not be used for diagnosis or treatment decisions.</p></div>
  </>;
}
function AlertsPage({ alerts, markRead, onClear, onSOS }) {
  const unreadCount = alerts.filter(alert => alert.status === 'Unread').length;
  const readCount = alerts.filter(alert => alert.status === 'Read').length;
  return <>
    <SectionTitle eyebrow="STAY INFORMED" title="Alerts & notifications" description="Review updates and keep track of items that may need your attention." action={<Button variant="outline" onClick={onClear}>Clear all</Button>}/>
    <div className="alert-summary">
      <div><span className="alert-summary-icon red"><Bell/></span><div><b>{unreadCount} unread</b><small>Needs your review</small></div></div>
      <div><span className="alert-summary-icon blue"><CheckCircle2/></span><div><b>{readCount} read</b><small>Already reviewed</small></div></div>
      <div><span className="alert-summary-icon green"><ShieldCheck/></span><div><b>Account alerts</b><small>Saved with your account</small></div></div>
    </div>
    <div className="panel alerts-panel">
      <div className="panel-heading"><div><h3>All notifications</h3><p>Latest activity appears first</p></div><span className="soft-badge blue">{alerts.length} total</span></div>
      {alerts.length ? alerts.map(alert => <div className="alert-item" key={alert.id}>
        <span className={`alert-symbol large ${alert.type}`}>{alert.type === 'success' ? <CheckCircle2/> : alert.type === 'info' ? <Pill/> : <AlertTriangle/>}</span>
        <div className="alert-item-copy"><div className="alert-title-row"><b>{alert.title}</b>{alert.status === 'Unread' && <span className="soft-badge red">Unread</span>}</div><p>{alert.detail}</p><small><Clock3 size={13}/>{alert.time}</small></div>
        {alert.status === 'Unread' && <Button variant="outline" onClick={() => markRead(alert.id)}>Mark read</Button>}
      </div>) : <EmptyState text="No notifications to show."/>}
    </div>
    <div className="sos-card"><div className="sos-icon"><Siren size={22}/></div><div><b>Need urgent help?</b><p>SOS is a demonstration only. Testing it adds a sample alert; it does not contact emergency services.</p></div><Button variant="danger" onClick={onSOS}><Siren size={16}/> Test SOS</Button></div>
  </>;
}
function FamilyPage({ profile, readings, go }) {
  const isFamilyAccount = profile.role === 'Family';
  const latest = readings[readings.length - 1];
  return <>
    <SectionTitle eyebrow="CARE, CONNECTED" title="Family dashboard" description="A shared view to help family members stay informed about their loved ones." action={<Button onClick={() => go('profile')}><UserPlus size={16}/> Manage contacts</Button>}/>
    <div className="family-welcome"><div className="family-person"><div className="person-avatar">{(profile.name || 'L')[0]}</div><div><span className="eyebrow">{isFamilyAccount ? 'FAMILY ACCOUNT' : 'ELDERA PROFILE'}</span><h2>{isFamilyAccount ? 'No member linked' : profile.name}</h2><p>{isFamilyAccount ? 'A member must share access before their readings appear here.' : `${profile.age || 'Age not set'} years · Care circle`}</p></div></div><span className={`soft-badge ${isFamilyAccount ? 'amber' : 'green'}`}><CheckCircle2 size={14}/>{isFamilyAccount ? 'Awaiting consent' : 'Your profile'}</span></div>
    <div className="metrics-grid family-metrics"><MetricCard icon={HeartPulse} label="Heart rate" value={latest?.heart ?? '--'} unit="bpm" note={latest ? 'Latest recorded reading' : 'No shared reading'} tone="rose"/><MetricCard icon={Gauge} label="Blood pressure" value={latest ? `${latest.bp}/${latest.diastolic}` : '--/--'} unit="mmHg" note={latest ? 'Latest recorded reading' : 'No shared reading'} tone="blue"/><MetricCard icon={Droplets} label="Glucose" value={latest?.glucose ?? '--'} unit="mg/dL" note={latest ? 'Latest recorded reading' : 'No shared reading'} tone="violet"/><MetricCard icon={Thermometer} label="Temperature" value={latest?.temp ?? '--'} unit="°C" note={latest ? 'Latest recorded reading' : 'No shared reading'} tone="amber"/></div>
    <div className="dashboard-grid">
      <div className="panel chart-panel"><div className="panel-heading"><div><h3>Recent health trends</h3><p>Recorded heart rate readings</p></div><button className="panel-link" onClick={() => go('history')}>Full history <ArrowRight size={14}/></button></div>{readings.length ? <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={readings}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f7"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#8a96a9', fontSize: 11 }}/><YAxis hide/><Tooltip content={<ChartTooltip/>}/><Area dataKey="heart" name="Heart rate" stroke="#397cdb" fill="#dceaff" strokeWidth={2.5}/></AreaChart></ResponsiveContainer></div> : <EmptyState text="No shared health readings are available yet."/>}</div>
      <div className="panel contact-panel"><div className="panel-heading"><div><h3>Care contacts</h3><p>People in the care circle</p></div></div><div className="contact-person"><div className="avatar">{(profile.contact || 'A')[0]}</div><div><b>{profile.contact || 'Family contact'}</b><small>{profile.contactPhone || 'Primary family contact'}</small></div><Phone size={16}/></div><div className="contact-person"><div className="avatar doctor-avatar">D</div><div><b>Care provider</b><small>Not connected in demo</small></div><Stethoscope size={16}/></div><div className="privacy-note"><LockKeyhole size={15}/> Shared access should always require the elderly user's consent.</div></div>
    </div>
  </>;
}
function makePatientDemoReadings(heartOffset, bpOffset, glucoseOffset) {
  return initialReadings.map((reading, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (initialReadings.length - index - 1));
    const key = dateKey(date);
    return {
      ...reading,
      date: key,
      day: readingDateLabel(key),
      heart: reading.heart + heartOffset,
      bp: reading.bp + bpOffset,
      glucose: reading.glucose + glucoseOffset
    };
  });
}
function ProviderPage({ profile, readings, query, setQuery, go }) {
  const [selected, setSelected] = useState(profile.role === 'Elderly' ? profile.name : 'Ramesh Kumar');
  const patients = [
    ...(profile.role === 'Elderly' ? [{ name: profile.name, age: profile.age, status: 'Current account', tone: 'green', readings }] : []),
    { name: 'Ramesh Kumar', age: 68, status: 'Sample patient', tone: 'amber', readings: makePatientDemoReadings(5, 6, 8) },
    { name: 'Meena Devi', age: 75, status: 'Sample patient', tone: 'green', readings: makePatientDemoReadings(-2, -3, -4) }
  ];
  const matchingPatients = patients.filter(patient => patient.name.toLowerCase().includes(query.toLowerCase()));
  const selectedPatient = matchingPatients.find(patient => patient.name === selected) || matchingPatients[0];
  const latest = selectedPatient?.readings[selectedPatient.readings.length - 1];
  return <>
    <SectionTitle eyebrow="PROVIDER WORKSPACE" title="Healthcare provider dashboard" description="Review patient summaries and sample health trends in one place." action={<span className="soft-badge blue"><Stethoscope size={14}/> Provider demo</span>}/>
    <div className="provider-stats"><div className="provider-stat"><span>Registered patients</span><b>12</b><small>Sample overview</small></div><div className="provider-stat"><span>Needs review</span><b>03</b><small>Illustrative count</small></div><div className="provider-stat"><span>Reports available</span><b>08</b><small>Demo records</small></div></div>
    <div className="provider-layout">
      <div className="panel patient-list-panel"><div className="panel-heading"><div><h3>Patient list</h3><p>Choose a patient to view summary</p></div></div><div className="search-box"><Search size={16}/><input placeholder="Search patients" value={query} onChange={event => setQuery(event.target.value)}/></div>{matchingPatients.map(patient => <button className={`patient-row ${selectedPatient?.name === patient.name ? 'selected' : ''}`} key={patient.name} onClick={() => setSelected(patient.name)}><div className="avatar">{patient.name[0]}</div><div><b>{patient.name}</b><small>Age {patient.age}</small></div><span className={`patient-status ${patient.tone}`}>{patient.status}</span></button>)}{matchingPatients.length === 0 && <EmptyState text="No matching patients."/>}</div>
      {selectedPatient ? <div className="panel patient-detail"><div className="panel-heading"><div><h3>{selectedPatient.name}</h3><p>Patient health summary · {selectedPatient.status}</p></div><span className={`soft-badge ${selectedPatient.tone === 'green' ? 'green' : 'amber'}`}>{selectedPatient.status}</span></div>{latest ? <><div className="patient-vitals"><div><small>Heart rate</small><b>{latest.heart} <em>bpm</em></b></div><div><small>Blood pressure</small><b>{latest.bp}/{latest.diastolic ?? 80} <em>mmHg</em></b></div><div><small>Glucose</small><b>{latest.glucose} <em>mg/dL</em></b></div></div><div className="chart-area provider-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={selectedPatient.readings}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f7"/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#8a96a9', fontSize: 11 }}/><YAxis hide/><Tooltip content={<ChartTooltip/>}/><Line dataKey="heart" name="Heart rate" stroke="#397cdb" strokeWidth={2.5}/><Line dataKey="bp" name="Systolic BP" stroke="#e58b9c" strokeWidth={2.3}/></LineChart></ResponsiveContainer></div></> : <EmptyState text="No readings available for this account."/>}<div className="provider-note"><AlertTriangle size={17}/><p>Sample profiles are illustrative and this dashboard does not provide clinical decisions.</p></div><Button variant="outline" onClick={() => go('history')}><FileText size={16}/> View health history</Button></div> : <div className="panel patient-detail"><EmptyState text="Search for a patient to view their summary."/></div>}
    </div>
  </>;
}
function ProfilePage({ profile, saveProfile, notify }) {
  const [draft, setDraft] = useState(profile);
  const [tab, setTab] = useState('Personal information');
  const [language, setLanguage] = useState(profile.language || 'English');
  const tabs = [['Personal information', UserRound], ['Emergency contacts', Phone], ['Notifications', Bell], ['Language', Languages], ['Security', ShieldCheck]];

  useEffect(() => setDraft(profile), [profile]);
  useEffect(() => setLanguage(profile.language || 'English'), [profile.language]);

  const persist = async (updates, message) => {
    try {
      const saved = await saveProfile(updates);
      setDraft(saved);
      notify(message);
      return true;
    } catch (error) {
      notify(error.message);
      return false;
    }
  };

  return <>
    <SectionTitle eyebrow="YOUR ACCOUNT" title="Profile & settings" description="Manage your personal information and preferences."/>
    <div className="profile-layout">
      <div className="panel profile-menu"><div className="profile-avatar-large">{(profile.name || 'L')[0]}</div><h3>{profile.name}</h3><p>{profile.email}</p>{tabs.map(([label, Icon]) => <button className={tab === label ? 'active' : ''} key={label} onClick={() => setTab(label)}><Icon size={17}/>{label}<ChevronRight size={15}/></button>)}</div>
      <div className="panel profile-form-panel">
        <div className="panel-heading"><div><h3>{tab}</h3><p>Update your Eldera account details.</p></div></div>
        {tab === 'Personal information' && <form className="profile-form" onSubmit={event => { event.preventDefault(); persist({ name: draft.name, email: draft.email, phone: draft.phone, age: draft.age }, 'Profile updated.'); }}>
          <label>Full name<input value={draft.name || ''} onChange={event => setDraft({ ...draft, name: event.target.value })}/></label>
          <label>Email address<input type="email" value={draft.email || ''} onChange={event => setDraft({ ...draft, email: event.target.value })}/></label>
          <label>Phone number<input value={draft.phone || ''} onChange={event => setDraft({ ...draft, phone: event.target.value })}/></label>
          <label>Age<input type="number" min="0" max="130" value={draft.age || ''} onChange={event => setDraft({ ...draft, age: event.target.value })}/></label>
          <Button type="submit">Save changes</Button>
        </form>}
        {tab === 'Emergency contacts' && <div className="settings-content">
          <div className="contact-person"><div className="avatar">{(draft.contact || 'A')[0]}</div><div><b>{draft.contact || 'Emergency contact'}</b><small>{draft.contactPhone || 'No phone number saved'}</small></div><Phone size={16}/></div>
          <label>Contact name<input value={draft.contact || ''} onChange={event => setDraft({ ...draft, contact: event.target.value })}/></label>
          <label>Contact phone<input type="tel" value={draft.contactPhone || ''} onChange={event => setDraft({ ...draft, contactPhone: event.target.value })}/></label>
          <Button onClick={() => persist({ contact: draft.contact, contactPhone: draft.contactPhone }, 'Emergency contact saved.')}>Save contact</Button>
        </div>}
        {tab === 'Notifications' && <SettingsToggles items={['Health reading alerts', 'Family notifications', 'Medication reminders', 'Weekly health summary']} profile={profile} saveProfile={saveProfile} notify={notify}/>}
        {tab === 'Language' && <div className="settings-content"><p>Choose your preferred display language.</p><select className="standalone-select" value={language} onChange={async event => { const nextLanguage = event.target.value; setLanguage(nextLanguage); if (!await persist({ language: nextLanguage }, 'Language preference saved.')) setLanguage(profile.language || 'English'); }}><option>English</option><option>Tamil (Coming soon)</option><option>Hindi (Coming soon)</option></select><p className="form-hint">Regional language support can be added in a future version.</p></div>}
        {tab === 'Security' && <div className="settings-content"><div className="security-row"><ShieldCheck/><div><b>Server-managed account</b><p>Your session is protected by an HTTP-only authentication cookie.</p></div></div><div className="security-row"><LockKeyhole/><div><b>MongoDB-backed data</b><p>Your profile and health records are loaded from your account in the Eldera API.</p></div></div></div>}
      </div>
    </div>
  </>;
}
function SettingsToggles({ items, profile, saveProfile, notify }) {
  const [enabled, setEnabled] = useState(() => items.map(item =>
    typeof profile.notificationSettings?.[item] === 'boolean' ? profile.notificationSettings[item] : true
  ));
  const [saving, setSaving] = useState(false);

  const toggle = async index => {
    const next = enabled.map((value, itemIndex) => itemIndex === index ? !value : value);
    setSaving(true);
    try {
      await saveProfile({
        notificationSettings: Object.fromEntries(items.map((item, itemIndex) => [item, next[itemIndex]]))
      });
      setEnabled(next);
      notify('Notification preference saved.');
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  };

  return <div className="settings-content">{items.map((item, index) => <label className="toggle-row" key={item}><span><b>{item}</b><small>Choose whether to receive this update.</small></span><input type="checkbox" checked={enabled[index]} disabled={saving} onChange={() => toggle(index)}/></label>)}</div>;
}
function Modal({ title, onClose, children }) { return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}><div className="modal"><div className="modal-head"><h3>{title}</h3><button className="icon-button" onClick={onClose}><X size={18}/></button></div>{children}</div></div>; }
function EmptyState({ text }) { return <div className="empty-state"><CircleHelp size={22}/><span>{text}</span></div>; }
