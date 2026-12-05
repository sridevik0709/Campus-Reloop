import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Building2, Eye, EyeOff, LogIn, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const COLLEGE_NAME = 'Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal';
const USN_REGEX = /^[1-9][A-Za-z]{2}\d{2}[A-Za-z]{2,4}\d{2,3}$/;

const DEMO_ACCOUNTS = [
  { label: 'Sri Devi K (Leader • AI&DS Sem 3)', identifier: 'sridevi.k@campus.edu', pwd: 'Campus@2026' },
  { label: 'Padmini (AI&DS Sem 3)', identifier: 'padmini@campus.edu', pwd: 'Campus@2026' },
  { label: 'Shripoorna (AI&DS Sem 3)', identifier: 'shripoorna@campus.edu', pwd: 'Campus@2026' },
  { label: 'T S Ritika (AI&DS Sem 3)', identifier: 'ritika.ts@campus.edu', pwd: 'Campus@2026' }
];

export default function AuthPage() {
  const navigate = useNavigate();
  const { user, saveSession } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [departments, setDepartments] = useState([]);
  const [loadingDepartments, setLoadingDepartments] = useState(true);

  const [loginForm, setLoginForm] = useState({ identifier: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    name: '',
    usn: '',
    email: '',
    password: '',
    confirmPassword: '',
    department: 'AIDS',
    admissionYear: 2025,
    semester: 3
  });

  useEffect(() => {
    document.title = mode === 'login' ? 'Student Login | Campus ReLoop' : 'Student Registration | Campus ReLoop';
  }, [mode]);

  useEffect(() => {
    let mounted = true;
    api.getDepartments()
      .then((list) => {
        if (!mounted) return;
        setDepartments(list);
        if (list.length > 0 && !list.some((d) => d.code === registerForm.department)) {
          setRegisterForm((prev) => ({ ...prev, department: list[0].code }));
        }
      })
      .catch(() => {
        if (mounted) setDepartments([]);
      })
      .finally(() => {
        if (mounted) setLoadingDepartments(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorBanner('');
    setSubmitting(true);
    try {
      const res = await api.login(loginForm);
      saveSession(res);
      showToast(`Welcome back, ${res.user.name}!`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setErrorBanner(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorBanner('');

    const normalizedUsn = registerForm.usn.trim().toUpperCase();
    if (!USN_REGEX.test(normalizedUsn)) {
      const msg = 'Invalid USN format. Enter a valid VTU/SMVITM USN such as 4MW25AD007.';
      setErrorBanner(msg);
      showToast(msg, 'error');
      return;
    }

    if (registerForm.password !== registerForm.confirmPassword) {
      const msg = 'Password and Confirm Password do not match.';
      setErrorBanner(msg);
      showToast(msg, 'error');
      return;
    }

    if (!registerForm.department) {
      const msg = 'Please select an active department.';
      setErrorBanner(msg);
      showToast(msg, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.register({
        ...registerForm,
        usn: normalizedUsn,
        admissionYear: Number(registerForm.admissionYear),
        semester: Number(registerForm.semester)
      });
      saveSession(res);
      showToast(`Account created for ${res.user.name} (${res.user.usn})!`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setErrorBanner(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (identifier, password = 'Campus@2026') => {
    setErrorBanner('');
    setSubmitting(true);
    try {
      const res = await api.login({ identifier, password });
      saveSession(res);
      showToast(`Signed in as ${res.user.name} (${res.user.usn})`, 'success');
      navigate('/dashboard');
    } catch (err) {
      setErrorBanner(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const passwordsMismatch =
    registerForm.confirmPassword.length > 0 && registerForm.password !== registerForm.confirmPassword;

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div style={{ maxWidth: '680px', marginInline: 'auto', display: 'grid', gap: '1.4rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <span className="badge badge-emerald" style={{ marginBlockEnd: '0.45rem' }}>
            <Building2 size={13} aria-hidden="true" /> {COLLEGE_NAME}
          </span>
          <h1 className="page-title">College Student Portal</h1>
          <p className="page-subtitle">
            Give Your Old Academic Resources a New Academic Life. Sign in with your USN or college email, or register with your department and batch.
          </p>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="glass-card" style={{ padding: '0.4rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
        <button
          type="button"
          className={`btn ${mode === 'login' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => { setMode('login'); setErrorBanner(''); }}
        >
          <LogIn size={16} aria-hidden="true" />
          <span>Student Login</span>
        </button>
        <button
          type="button"
          className={`btn ${mode === 'register' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => { setMode('register'); setErrorBanner(''); }}
        >
          <UserPlus size={16} aria-hidden="true" />
          <span>Register Student USN</span>
        </button>
      </div>

      {errorBanner && (
        <div role="alert" className="alert-error" style={{ fontSize: '0.9rem' }}>
          <span>{errorBanner}</span>
        </div>
      )}

      {mode === 'login' ? (
        <form className="glass-panel form-grid" style={{ padding: '1.75rem' }} onSubmit={handleLoginSubmit}>
          <div className="field">
            <label htmlFor="login-identifier">College Email ID or USN</label>
            <span id="login-id-hint" className="field-hint">
              Example: sridevi.k@campus.edu or 4MW25AD007
            </span>
            <input
              id="login-identifier"
              name="identifier"
              type="text"
              className="input-control"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck="false"
              aria-describedby="login-id-hint"
              value={loginForm.identifier}
              onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
            />
            <span className="error-msg">Please enter your College Email ID or USN.</span>
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className="input-control"
                style={{ flex: 1 }}
                required
                minLength={6}
                autoComplete="current-password"
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              />
              <button
                type="button"
                className="btn btn-ghost"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
              >
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            </div>
            <span className="error-msg">Password must be at least 6 characters.</span>
          </div>

          <button type="submit" className="btn btn-cyan" disabled={submitting}>
            {submitting ? 'Authenticating...' : 'Sign In to Campus ReLoop'}
          </button>
        </form>
      ) : (
        <form className="glass-panel form-grid" style={{ padding: '1.75rem' }} onSubmit={handleRegisterSubmit}>
          <div
            className="blue-highlight"
            style={{
              padding: '0.7rem 0.9rem',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.84rem',
              fontWeight: 500
            }}
          >
            Institution: <strong>{COLLEGE_NAME}</strong>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="reg-name">1. Full Name</label>
              <input
                id="reg-name"
                name="name"
                type="text"
                className="input-control"
                required
                minLength={2}
                maxLength={120}
                autoComplete="name"
                placeholder="e.g. Ananya Shetty"
                value={registerForm.name}
                onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
              />
              <span className="error-msg">Enter your full name (2–120 characters).</span>
            </div>

            <div className="field">
              <label htmlFor="reg-usn">2. USN (University Seat Number)</label>
              <span id="usn-hint" className="field-hint">SMVITM/VTU format: e.g. 4MW25AD007</span>
              <input
                id="reg-usn"
                name="usn"
                type="text"
                className="input-control mono"
                required
                minLength={8}
                maxLength={16}
                pattern="^[1-9][A-Za-z]{2}[0-9]{2}[A-Za-z]{2,4}[0-9]{2,3}$"
                autoCorrect="off"
                spellCheck="false"
                placeholder="4MW25AD007"
                aria-describedby="usn-hint"
                value={registerForm.usn}
                onChange={(e) => setRegisterForm({ ...registerForm, usn: e.target.value.toUpperCase() })}
              />
              <span className="error-msg">Enter a valid 10-character VTU/SMVITM USN (e.g. 4MW25AD007).</span>
            </div>
          </div>

          <div className="field">
            <label htmlFor="reg-email">3. College Email ID</label>
            <span id="email-hint" className="field-hint">Use your official college email (e.g. name.25ad007@sode-edu.in)</span>
            <input
              id="reg-email"
              name="email"
              type="email"
              className="input-control"
              required
              autoComplete="email"
              placeholder="student@sode-edu.in"
              aria-describedby="email-hint"
              value={registerForm.email}
              onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
            />
            <span className="error-msg">Enter a valid college email address.</span>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="reg-password">4. Password</label>
              <span id="reg-pwd-hint" className="field-hint">Minimum 6 characters. Hashed securely with BCrypt.</span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="input-control"
                  style={{ flex: 1 }}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  aria-describedby="reg-pwd-hint"
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                />
                <button
                  type="button"
                  className="btn btn-ghost"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((s) => !s)}
                >
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
              <span className="error-msg">Password must be at least 6 characters.</span>
            </div>

            <div className="field">
              <label htmlFor="reg-confirm-password">5. Confirm Password</label>
              <span id="reg-cpwd-hint" className="field-hint">Re-enter the exact same password.</span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  id="reg-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="input-control"
                  style={{ flex: 1 }}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  aria-describedby="reg-cpwd-hint"
                  value={registerForm.confirmPassword}
                  onChange={(e) => setRegisterForm({ ...registerForm, confirmPassword: e.target.value })}
                />
                <button
                  type="button"
                  className="btn btn-ghost"
                  aria-pressed={showConfirmPassword}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  onClick={() => setShowConfirmPassword((s) => !s)}
                >
                  {showConfirmPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
              {passwordsMismatch && (
                <span style={{ color: 'var(--accent-rose)', fontSize: '0.82rem', fontWeight: 600 }}>
                  Passwords do not match.
                </span>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="reg-dept">6. Department / Branch</label>
            <select
              id="reg-dept"
              name="department"
              className="select-control"
              required
              disabled={loadingDepartments || departments.length === 0}
              value={registerForm.department}
              onChange={(e) => setRegisterForm({ ...registerForm, department: e.target.value })}
            >
              {loadingDepartments && <option value="">Loading college departments...</option>}
              {!loadingDepartments && departments.length === 0 && (
                <option value="">No departments available — contact administrator</option>
              )}
              {departments.map((dept) => (
                <option key={dept.code} value={dept.code}>
                  {dept.name} ({dept.code})
                </option>
              ))}
            </select>
            <span className="field-hint">
              Configured dynamically by SMVITM Bantakal administrators. Connect directly to your branch feed &amp; senior batch archives.
            </span>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="reg-year">7. Admission Year</label>
              <input
                id="reg-year"
                name="admissionYear"
                type="number"
                className="input-control"
                required
                min={2015}
                max={2035}
                step={1}
                placeholder="e.g. 2025"
                value={registerForm.admissionYear}
                onChange={(e) => setRegisterForm({ ...registerForm, admissionYear: e.target.value })}
              />
              <span className="field-hint">Your admission batch year (e.g. 2021–2026).</span>
            </div>

            <div className="field">
              <label htmlFor="reg-sem">8. Current Semester</label>
              <select
                id="reg-sem"
                name="semester"
                className="select-control"
                required
                value={registerForm.semester}
                onChange={(e) => setRegisterForm({ ...registerForm, semester: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={sem}>Semester {sem}</option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-cyan" disabled={submitting || passwordsMismatch || departments.length === 0}>
            {submitting ? 'Creating Student Account...' : 'Create SMVITM Student Account'}
          </button>
        </form>
      )}

      {/* Quick Demo Sign-in for Viva / Testing */}
      <div className="glass-card" style={{ padding: '1.25rem', display: 'grid', gap: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-indigo)', fontWeight: 600, fontSize: '0.9rem' }}>
          <Sparkles size={16} aria-hidden="true" />
          <span>Quick Demo Login (Team 7 Seeded AI&amp;DS Accounts)</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.6rem' }}>
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.identifier}
              type="button"
              className="btn btn-ghost"
              disabled={submitting}
              style={{ justifyContent: 'flex-start', fontSize: '0.82rem', padding: '0.5rem 0.75rem' }}
              onClick={() => quickDemoLogin(acc.identifier, acc.pwd)}
            >
              {acc.label}
            </button>
          ))}
        </div>
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.7rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.6rem' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            <ShieldCheck size={15} color="#047857" aria-hidden="true" />
            Administrator access for configuring college departments:
          </span>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={submitting}
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.75rem', minBlockSize: 36 }}
            onClick={() => quickDemoLogin('admin@smvitm.edu', 'Admin@2026')}
          >
            Sign In as SMVITM College Admin
          </button>
        </div>
      </div>
    </div>
  );
}
