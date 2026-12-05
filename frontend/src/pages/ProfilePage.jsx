import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Save, UserCircle } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ProfilePage() {
  const { user, updateUserProfile } = useAuth();
  const { showToast } = useToast();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    semester: user?.semester || 3,
    admissionYear: user?.admissionYear || 2025
  });

  useEffect(() => {
    document.title = 'My Profile | Campus ReLoop';
    if (user) {
      setForm({
        name: user.name || '',
        semester: user.semester || 3,
        admissionYear: user.admissionYear || 2025
      });
    }
  }, [user?.id, user?.name, user?.semester, user?.admissionYear]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateProfile({
        name: form.name.trim(),
        semester: Number(form.semester),
        admissionYear: Number(form.admissionYear)
      });
      updateUserProfile(updated);
      setEditing(false);
      showToast('Profile details updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="glass-panel" style={{ padding: '2.25rem', textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
        <h1 className="page-title">My Student Profile</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Sign in to inspect your college profile, USN, department, batch year, and exchange credits.</p>
        <Link to="/auth" className="btn btn-primary">Student Login</Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '820px', display: 'grid', gap: '1.5rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <span className="badge badge-emerald" style={{ marginBlockEnd: '0.45rem' }}>
            <UserCircle size={13} aria-hidden="true" /> Student Academic Identity
          </span>
          <h1 className="page-title">My Profile</h1>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
          <Link to="/settings" className="btn btn-ghost">
            Department &amp; Visibility Settings
          </Link>
          <button
            type="button"
            className={`btn ${editing ? 'btn-ghost' : 'btn-primary'}`}
            onClick={() => setEditing((v) => !v)}
          >
            {editing ? 'Cancel Edit' : 'Edit Profile'}
          </button>
        </div>
      </div>

      <section className="glass-panel" style={{ padding: '1.75rem', display: 'grid', gap: '1.25rem' }}>
        <div
          className="mint-highlight"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-sm)',
            fontWeight: 600,
            fontSize: '0.9rem'
          }}
        >
          <Building2 size={17} aria-hidden="true" />
          <span>{user.collegeName || 'Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal'}</span>
        </div>

        <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.1rem' }}>
          <div>
            <dt style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Full Name</dt>
            <dd style={{ margin: 0, fontWeight: 700, fontSize: '1.05rem' }}>{user.name}</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>USN</dt>
            <dd className="mono" style={{ margin: 0, fontWeight: 700 }}>{user.usn}</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>College Email ID</dt>
            <dd style={{ margin: 0, fontWeight: 600 }}>{user.email}</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Department / Branch</dt>
            <dd style={{ margin: 0, fontWeight: 600 }}>
              {user.departmentName ? `${user.departmentName} (${user.department})` : user.department}
            </dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Admission Year / Batch</dt>
            <dd style={{ margin: 0, fontWeight: 600 }}>{user.admissionYear ? `${user.admissionYear} Batch` : 'Not set'}</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Current Semester</dt>
            <dd style={{ margin: 0, fontWeight: 600 }}>Semester {user.semester}</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Account Role</dt>
            <dd style={{ margin: 0, fontWeight: 600 }}>{user.role}</dd>
          </div>
          <div>
            <dt style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Exchange Credits</dt>
            <dd style={{ margin: 0, fontWeight: 700, color: 'var(--accent-emerald)' }}>{user.exchangeCredits ?? 0} Cr</dd>
          </div>
        </dl>

        {editing && (
          <form onSubmit={handleSaveProfile} className="glass-card form-grid" style={{ padding: '1.25rem', background: 'var(--surface-muted)' }}>
            <h2 style={{ fontSize: '1.08rem' }}>Update Student Profile</h2>
            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="prof-name">Full Name</label>
                <input
                  id="prof-name"
                  type="text"
                  className="input-control"
                  required
                  minLength={2}
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="prof-batch">Admission Batch</label>
                <input
                  id="prof-batch"
                  type="number"
                  min={2015}
                  max={2035}
                  className="input-control"
                  required
                  value={form.admissionYear}
                  onChange={(e) => setForm({ ...form, admissionYear: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="prof-sem">Current Semester</label>
                <select
                  id="prof-sem"
                  className="select-control"
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>Semester {s}</option>
                  ))}
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving} style={{ justifySelf: 'start' }}>
              <Save size={15} aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
