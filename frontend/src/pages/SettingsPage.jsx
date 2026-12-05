import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Eye, Flag, Lock, Plus, RotateCcw, Settings, ShieldCheck, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function SettingsPage() {
  const { user, updateUserProfile } = useAuth();
  const { showToast } = useToast();

  const isAdmin = user?.role === 'ADMIN';
  const [departments, setDepartments] = useState([]);
  const [reports, setReports] = useState([]);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [newDept, setNewDept] = useState({ code: '', name: '', publicSharingDefault: false });
  const [busy, setBusy] = useState(false);

  const loadDepartments = async () => {
    setLoadingDepts(true);
    try {
      const list = await api.getDepartments(isAdmin);
      setDepartments(list);
      if (isAdmin) {
        const repList = await api.listResourceReports();
        setReports(repList);
      } else {
        setReports([]);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoadingDepts(false);
    }
  };

  const handleReportStatus = async (reportId, status) => {
    setBusy(true);
    try {
      const updated = await api.updateResourceReportStatus(reportId, status);
      setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      showToast(`Report marked as ${updated.status}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    document.title = 'Settings | Campus ReLoop';
    loadDepartments();
  }, [isAdmin]);

  const handleToggleStudentCrossDept = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const updated = await api.updatePreferences({
        allowCrossDepartmentFeed: !user.allowCrossDepartmentFeed
      });
      updateUserProfile(updated);
      showToast(
        updated.allowCrossDepartmentFeed
          ? 'Cross-department public resource browsing enabled.'
          : 'Switched back to your own department feed only.',
        'success'
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const created = await api.addDepartment({
        code: newDept.code.trim().toUpperCase(),
        name: newDept.name.trim(),
        publicSharingDefault: newDept.publicSharingDefault
      });
      showToast(`Added department ${created.name} (${created.code}).`, 'success');
      setNewDept({ code: '', name: '', publicSharingDefault: false });
      await loadDepartments();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleVisibility = async (dept, field) => {
    setBusy(true);
    try {
      const payload = { [field]: !dept[field] };
      const updated = await api.updateDepartmentVisibility(dept.code, payload);
      setDepartments((prev) => prev.map((d) => (d.code === updated.code ? updated : d)));
      showToast(`Updated visibility rule for ${updated.code}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveDepartment = async (code) => {
    setBusy(true);
    try {
      const res = await api.removeDepartment(code);
      showToast(res.message, 'info');
      await loadDepartments();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreDepartment = async (code) => {
    setBusy(true);
    try {
      const updated = await api.toggleDepartmentStatus(code, true);
      showToast(`Restored ${updated.name} (${updated.code}).`, 'success');
      await loadDepartments();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ maxWidth: '1040px', display: 'grid', gap: '1.5rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <span className="badge badge-navy" style={{ marginBlockEnd: '0.45rem' }}>
            <Settings size={13} aria-hidden="true" /> Campus Configuration &amp; Visibility Rules
          </span>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            Manage department-wise student connections, cross-department public feed opt-in, and administrator access rules at SMVITM Bantakal.
          </p>
        </div>
      </div>

      {/* Student Department Connection & Cross-Dept Opt-In */}
      <section className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.18rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Eye size={18} color="#047857" aria-hidden="true" />
              <span>Department Feed Connection &amp; Visibility</span>
            </h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBlockStart: '0.2rem' }}>
              By default, Campus ReLoop connects you strictly to your own department so unrelated branches do not clutter your academic feed.
            </p>
          </div>
          {user && (
            <span className={`badge ${user.allowCrossDepartmentFeed ? 'badge-cyan' : 'badge-emerald'}`}>
              {user.allowCrossDepartmentFeed ? 'Public Cross-Dept Opted In' : 'Own Department Only (Default)'}
            </span>
          )}
        </div>

        {!user ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
            <p style={{ color: 'var(--text-secondary)' }}>Sign in with your SMVITM student account to manage department visibility preferences.</p>
            <Link to="/auth" className="btn btn-primary">Student Login</Link>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gap: '0.9rem',
              padding: '1rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-muted)',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <div style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
              <strong>Connected Path:</strong>{' '}
              <span className="mono" style={{ color: 'var(--accent-indigo)' }}>
                SMVITM Bantakal → {user.departmentName || user.department} ({user.department}) →{' '}
                {user.admissionYear ? `${user.admissionYear} Batch` : 'Batch'} → Semester {user.semester}
              </span>
            </div>

            {user.crossDepartmentAllowedByDepartment === false ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.7rem 0.9rem',
                  borderRadius: 'var(--radius-sm)',
                  background: 'rgba(245, 158, 11, 0.16)',
                  color: 'var(--accent-amber)',
                  fontSize: '0.86rem',
                  fontWeight: 500
                }}
              >
                <Lock size={16} aria-hidden="true" />
                <span>
                  College administrator has currently restricted cross-department browsing for {user.department}. Only {user.department} resources are visible.
                </span>
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                    Browse publicly shared resources from other departments
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    When enabled, publicly shared items from other branches also appear alongside your {user.department} feed. Private branch items remain restricted.
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn ${user.allowCrossDepartmentFeed ? 'btn-primary' : 'btn-ghost'}`}
                  disabled={busy}
                  aria-pressed={user.allowCrossDepartmentFeed}
                  onClick={handleToggleStudentCrossDept}
                >
                  {user.allowCrossDepartmentFeed ? 'Disable Cross-Dept Browsing' : 'Enable Cross-Dept Public Feed'}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Department Configuration & Visibility Rules (Dynamic + Admin Manageable) */}
      <section className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gap: '1.1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <h2 style={{ fontSize: '1.15rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Building2 size={18} color="#0F4C81" aria-hidden="true" />
              <span>College Departments &amp; Visibility Access Rules</span>
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBlockStart: '0.2rem' }}>
              Departments and branch access rules are stored dynamically in MySQL and managed by college administrators.
            </p>
          </div>
          {isAdmin && (
            <span className="badge badge-emerald">
              <ShieldCheck size={13} aria-hidden="true" /> Admin Controls Active
            </span>
          )}
        </div>

        {isAdmin && (
          <form onSubmit={handleAddDepartment} className="dept-admin-form-grid">
            <div className="field">
              <label htmlFor="dept-code">Dept Code</label>
              <input
                id="dept-code"
                type="text"
                className="input-control mono"
                required
                minLength={2}
                maxLength={20}
                placeholder="e.g. AIML"
                value={newDept.code}
                onChange={(e) => setNewDept({ ...newDept, code: e.target.value.toUpperCase() })}
              />
            </div>

            <div className="field">
              <label htmlFor="dept-name">Department Full Name</label>
              <input
                id="dept-name"
                type="text"
                className="input-control"
                required
                minLength={3}
                maxLength={140}
                placeholder="e.g. Artificial Intelligence and Machine Learning"
                value={newDept.name}
                onChange={(e) => setNewDept({ ...newDept, name: e.target.value })}
              />
            </div>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.84rem', minBlockSize: 44 }}>
              <input
                type="checkbox"
                checked={newDept.publicSharingDefault}
                onChange={(e) => setNewDept({ ...newDept, publicSharingDefault: e.target.checked })}
              />
              <span>Public by default</span>
            </label>

            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Plus size={16} aria-hidden="true" />
              <span>Add Department</span>
            </button>
          </form>
        )}

        {loadingDepts ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading departments...</p>
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Configured college departments and visibility rules">
            <table className="cr-table">
              <thead>
                <tr>
                  <th scope="col">Code</th>
                  <th scope="col">Department Name</th>
                  <th scope="col">Status</th>
                  <th scope="col">Cross-Dept Allowed</th>
                  <th scope="col">Own-Dept Default Lock</th>
                  <th scope="col">Public Share Default</th>
                  {isAdmin && <th scope="col">Admin Action</th>}
                </tr>
              </thead>
              <tbody>
                {departments.map((dept) => (
                  <tr key={dept.code}>
                    <td className="mono" style={{ fontWeight: 700 }}>{dept.code}</td>
                    <td>{dept.name}</td>
                    <td>
                      <span className={`badge ${dept.active ? 'badge-emerald' : 'badge-amber'}`}>
                        {dept.active ? 'Offered' : 'Removed'}
                      </span>
                    </td>
                    <td>
                      {isAdmin ? (
                        <button
                          type="button"
                          className={`btn ${dept.allowCrossDepartmentBrowse ? 'btn-cyan' : 'btn-ghost'}`}
                          disabled={busy}
                          style={{ minBlockSize: 32, padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                          onClick={() => handleToggleVisibility(dept, 'allowCrossDepartmentBrowse')}
                        >
                          {dept.allowCrossDepartmentBrowse ? 'Allowed' : 'Blocked'}
                        </button>
                      ) : (
                        <span className="badge">{dept.allowCrossDepartmentBrowse ? 'Allowed' : 'Restricted'}</span>
                      )}
                    </td>
                    <td>
                      {isAdmin ? (
                        <button
                          type="button"
                          className={`btn ${dept.restrictFeedToOwnDepartmentByDefault ? 'btn-primary' : 'btn-ghost'}`}
                          disabled={busy}
                          style={{ minBlockSize: 32, padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                          onClick={() => handleToggleVisibility(dept, 'restrictFeedToOwnDepartmentByDefault')}
                        >
                          {dept.restrictFeedToOwnDepartmentByDefault ? 'Isolated Default' : 'Open Default'}
                        </button>
                      ) : (
                        <span className="badge">{dept.restrictFeedToOwnDepartmentByDefault ? 'Isolated' : 'Open'}</span>
                      )}
                    </td>
                    <td>
                      {isAdmin ? (
                        <button
                          type="button"
                          className={`btn ${dept.publicSharingDefault ? 'btn-emerald' : 'btn-ghost'}`}
                          disabled={busy}
                          style={{ minBlockSize: 32, padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                          onClick={() => handleToggleVisibility(dept, 'publicSharingDefault')}
                        >
                          {dept.publicSharingDefault ? 'Public' : 'Dept-Only'}
                        </button>
                      ) : (
                        <span className="badge">{dept.publicSharingDefault ? 'Public' : 'Dept-Only'}</span>
                      )}
                    </td>
                    {isAdmin && (
                      <td>
                        {dept.active ? (
                          <button
                            type="button"
                            className="btn btn-danger"
                            disabled={busy}
                            style={{ minBlockSize: 32, padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                            onClick={() => handleRemoveDepartment(dept.code)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            disabled={busy}
                            style={{ minBlockSize: 32, padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                            onClick={() => handleRestoreDepartment(dept.code)}
                          >
                            <RotateCcw size={14} aria-hidden="true" />
                            <span>Restore</span>
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {isAdmin && (
        <section className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gap: '1rem' }}>
          <h2 style={{ fontSize: '1.15rem', display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <Flag size={18} color="#B45309" aria-hidden="true" />
            <span>Reported Academic Resources</span>
          </h2>
          {reports.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No student reports pending review.</p>
          ) : (
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Reported academic resources">
              <table className="cr-table">
                <thead>
                  <tr>
                    <th scope="col">Resource</th>
                    <th scope="col">Dept</th>
                    <th scope="col">Reporter</th>
                    <th scope="col">Reason</th>
                    <th scope="col">Status</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((rep) => (
                    <tr key={rep.id}>
                      <td><strong>{rep.resourceTitle}</strong></td>
                      <td className="mono">{rep.department}</td>
                      <td>{rep.reporterName} ({rep.reporterUsn})</td>
                      <td>{rep.reason}{rep.details ? ` — ${rep.details}` : ''}</td>
                      <td><span className={`badge ${rep.status === 'OPEN' ? 'badge-amber' : 'badge-emerald'}`}>{rep.status}</span></td>
                      <td style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={busy}
                          style={{ minBlockSize: 32, padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                          onClick={() => handleReportStatus(rep.id, 'RESOLVED')}
                        >
                          Mark Resolved
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
