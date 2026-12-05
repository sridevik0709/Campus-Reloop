import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Download,
  Eye,
  FileText,
  FlaskConical,
  Search,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const MANUAL_TYPES = [
  'Lab Manual & Experiment',
  'Experiment Explanation',
  'Lab Record',
  'Observations & Viva',
  'Reference PDF'
];

const ACCEPTED_LAB_FILES = '.pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.gif,.zip,.txt';

export default function LabManualsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('browse'); // 'browse' | 'upload'
  const [departments, setDepartments] = useState([]);
  const [groupedData, setGroupedData] = useState(null);
  const [selectedExp, setSelectedExp] = useState(null);
  const [selectedCourseExps, setSelectedCourseExps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & Filters
  const [filters, setFilters] = useState({
    search: '',
    department: user?.department || 'ALL',
    semester: ''
  });

  // Upload Form
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    department: user?.department || 'AIDS',
    semester: user?.semester || 3,
    labName: '',
    subjectCode: '',
    experimentNumber: 1,
    experimentTitle: '',
    manualType: 'Lab Manual & Experiment',
    aim: '',
    requiredTools: '',
    algorithmProcedure: '',
    programCode: '',
    expectedOutput: '',
    explanation: '',
    importantObservations: '',
    vivaQuestions: '',
    publiclyShared: false
  });

  // Preview Modal
  const previewDialogRef = useRef(null);
  const [previewState, setPreviewState] = useState(null);

  const loadLabManuals = async (activeFilters = filters) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getGroupedLabManuals({
        search: activeFilters.search,
        department: activeFilters.department === 'ALL' ? undefined : activeFilters.department,
        semester: activeFilters.semester || undefined
      });
      setGroupedData(data);

      // Keep selection synced or pick first experiment automatically if available
      let firstCourse = null;
      for (const d of data.departments || []) {
        for (const s of d.semesters || []) {
          for (const lab of s.labs || []) {
            if (!firstCourse && lab.experiments.length > 0) {
              firstCourse = lab.experiments;
            }
            if (selectedExp) {
              const found = lab.experiments.find((ex) => ex.id === selectedExp.id);
              if (found) {
                setSelectedExp(found);
                setSelectedCourseExps(lab.experiments);
                firstCourse = null;
                return;
              }
            }
          }
        }
      }
      if (firstCourse) {
        setSelectedExp(firstCourse[0]);
        setSelectedCourseExps(firstCourse);
      } else {
        setSelectedExp(null);
        setSelectedCourseExps([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Lab Manuals & Experiments | Campus ReLoop';
    api.getDepartments()
      .then((list) => setDepartments(list))
      .catch(() => setDepartments([]));
  }, []);

  useEffect(() => {
    const nextFilters = {
      ...filters,
      department: user && !user.allowCrossDepartmentFeed && user.role !== 'ADMIN'
        ? user.department
        : filters.department
    };
    setFilters(nextFilters);
    if (user) {
      setForm((prev) => ({
        ...prev,
        department: user.department || prev.department,
        semester: user.semester || prev.semester
      }));
    }
    loadLabManuals(nextFilters);
  }, [user?.id, user?.department, user?.allowCrossDepartmentFeed]);

  useEffect(() => {
    return () => {
      if (previewState?.url) URL.revokeObjectURL(previewState.url);
    };
  }, [previewState]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    loadLabManuals(filters);
  };

  const handleResetFilters = () => {
    const clean = {
      search: '',
      department: user?.department && !user?.allowCrossDepartmentFeed ? user.department : 'ALL',
      semester: ''
    };
    setFilters(clean);
    loadLabManuals(clean);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('department', form.department);
      fd.append('semester', String(form.semester));
      fd.append('labName', form.labName.trim());
      fd.append('subjectCode', form.subjectCode.trim().toUpperCase());
      fd.append('experimentNumber', String(form.experimentNumber));
      fd.append('experimentTitle', form.experimentTitle.trim());
      fd.append('manualType', form.manualType);
      fd.append('aim', form.aim.trim());
      fd.append('requiredTools', form.requiredTools.trim());
      fd.append('algorithmProcedure', form.algorithmProcedure.trim());
      fd.append('programCode', form.programCode);
      fd.append('expectedOutput', form.expectedOutput);
      fd.append('explanation', form.explanation);
      fd.append('importantObservations', form.importantObservations);
      fd.append('vivaQuestions', form.vivaQuestions);
      fd.append('publiclyShared', String(form.publiclyShared));
      if (selectedFile) {
        fd.append('file', selectedFile);
      }

      const created = await api.uploadLabManual(fd);
      showToast(`Added Experiment ${created.experimentNumber}: "${created.experimentTitle}"!`, 'success');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setForm((prev) => ({
        ...prev,
        experimentNumber: Number(prev.experimentNumber) + 1,
        experimentTitle: '',
        aim: '',
        algorithmProcedure: '',
        programCode: '',
        expectedOutput: '',
        explanation: '',
        importantObservations: '',
        vivaQuestions: ''
      }));
      setSelectedExp(created);
      setActiveTab('browse');
      await loadLabManuals(filters);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSelectExperiment = (labCourse, exp) => {
    setSelectedCourseExps(labCourse.experiments);
    setSelectedExp(exp);
  };

  const stepExperiment = (delta) => {
    if (!selectedExp || selectedCourseExps.length === 0) return;
    const idx = selectedCourseExps.findIndex((e) => e.id === selectedExp.id);
    if (idx < 0) return;
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < selectedCourseExps.length) {
      setSelectedExp(selectedCourseExps[nextIdx]);
    }
  };

  const handleDownloadAttachment = async (exp) => {
    try {
      const blob = await api.fetchLabManualBlob(exp.id, 'download');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = exp.originalFileName || `lab_exp_${exp.experimentNumber}.${exp.fileExtension || 'pdf'}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Downloaded "${a.download}".`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleExportSummary = async (exp) => {
    try {
      const blob = await api.fetchLabManualBlob(exp.id, 'export');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${exp.subjectCode}_Exp${exp.experimentNumber}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Exported experiment guide (.txt).', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePreviewAttachment = async (exp) => {
    if (!exp.hasAttachment) {
      showToast('No file uploaded for this experiment. Use "Export Study Sheet (.txt)" to download full structured steps.', 'info');
      return;
    }
    if (!exp.previewSupported) {
      await handleDownloadAttachment(exp);
      return;
    }
    try {
      const blob = await api.fetchLabManualBlob(exp.id, 'preview');
      const url = URL.createObjectURL(blob);
      const ext = (exp.fileExtension || '').toLowerCase();
      let textPreview = null;
      if (ext === 'txt') {
        textPreview = await blob.text();
      }
      setPreviewState({
        title: `Exp ${exp.experimentNumber}: ${exp.experimentTitle}`,
        fileName: exp.originalFileName,
        url,
        isPdf: ext === 'pdf',
        isImage: ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext),
        textPreview
      });
      previewDialogRef.current?.showModal();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const closePreview = () => {
    previewDialogRef.current?.close();
    if (previewState?.url) URL.revokeObjectURL(previewState.url);
    setPreviewState(null);
  };

  const handleCopyCode = async (codeText) => {
    try {
      await navigator.clipboard.writeText(codeText);
      showToast('Program code copied to clipboard.', 'success');
    } catch {
      showToast('Copy failed. Please select text manually.', 'error');
    }
  };

  const handleDeleteLabManual = async (exp) => {
    try {
      await api.deleteLabManual(exp.id);
      showToast(`Deleted Experiment ${exp.experimentNumber}: "${exp.experimentTitle}".`, 'info');
      setSelectedExp(null);
      await loadLabManuals(filters);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const currentCourseIdx = selectedExp
    ? selectedCourseExps.findIndex((e) => e.id === selectedExp.id)
    : -1;

  return (
    <div style={{ display: 'grid', gap: '1.6rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <span className="badge badge-cyan" style={{ marginBlockEnd: '0.45rem' }}>
            <FlaskConical size={13} aria-hidden="true" /> Practical Labs &amp; Experiment Guides
          </span>
          <h1 className="page-title">Lab Manuals &amp; Experiments</h1>
          <p className="page-subtitle">
            Browse experiments step by step (Department → Semester → Lab Name → Experiment 1..N) with aims, tools, algorithms, code, outputs, viva questions, and PDFs.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn ${activeTab === 'browse' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setActiveTab('browse')}
          >
            <FileText size={16} aria-hidden="true" />
            <span>Browse Experiments</span>
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'upload' ? 'btn-cyan' : 'btn-ghost'}`}
            onClick={() => setActiveTab('upload')}
          >
            <Upload size={16} aria-hidden="true" />
            <span>Add Lab Manual / Experiment</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="alert-error">
          <span>{error}</span>
        </div>
      )}

      {/* TAB 1: EXPERIMENT-BY-EXPERIMENT BROWSER */}
      {activeTab === 'browse' && (
        <>
          <search>
            <form className="glass-panel" style={{ padding: '1.2rem', display: 'grid', gap: '0.9rem' }} onSubmit={handleFilterSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '0.85rem', alignItems: 'end' }}>
                <div className="field">
                  <label htmlFor="lm-search">Search Lab, Experiment, or Viva Topic</label>
                  <input
                    id="lm-search"
                    type="search"
                    className="input-control"
                    placeholder="e.g. Java Programming Lab, Inheritance..."
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="lm-dept">Department</label>
                  <select
                    id="lm-dept"
                    className="select-control"
                    value={filters.department}
                    onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                  >
                    {(!user || user.allowCrossDepartmentFeed || user.role === 'ADMIN') && (
                      <option value="ALL">All Accessible Departments</option>
                    )}
                    {departments
                      .filter((d) => !user || user.allowCrossDepartmentFeed || user.role === 'ADMIN' || d.code === user.department)
                      .map((d) => (
                        <option key={d.code} value={d.code}>{d.name} ({d.code})</option>
                      ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="lm-sem">Semester</label>
                  <select
                    id="lm-sem"
                    className="select-control"
                    value={filters.semester}
                    onChange={(e) => setFilters({ ...filters, semester: e.target.value })}
                  >
                    <option value="">All Semesters</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '0.55rem' }}>
                  <button type="button" className="btn btn-ghost" onClick={handleResetFilters}>Reset</button>
                  <button type="submit" className="btn btn-primary">
                    <Search size={15} aria-hidden="true" />
                    <span>Filter</span>
                  </button>
                </div>
              </div>
            </form>
          </search>

          {loading ? (
            <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>Loading lab manuals...</div>
          ) : !groupedData?.departments || groupedData.departments.length === 0 ? (
            <div className="glass-panel" style={{ padding: '2.25rem', textAlign: 'center', display: 'grid', gap: '0.9rem', justifyItems: 'center' }}>
              <FlaskConical size={30} color="#0284C7" aria-hidden="true" />
              <h2 style={{ fontSize: '1.25rem' }}>No lab manuals or experiments uploaded yet</h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '52ch' }}>
                Add real experiment procedures, Java/Python lab programs, viva questions, or lab record PDFs for your department.
              </p>
              <button type="button" className="btn btn-cyan" onClick={() => setActiveTab('upload')}>
                <Upload size={16} aria-hidden="true" />
                <span>Upload First Experiment Guide</span>
              </button>
            </div>
          ) : (
            <div className="lab-explorer-grid">
              {/* Left Navigation: Department -> Semester -> Lab -> Experiment 1..N */}
              <aside className="glass-panel" style={{ padding: '1.1rem', display: 'grid', gap: '1rem' }} aria-label="Lab curriculum explorer">
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Lab Curriculum ({groupedData.totalExperiments} experiments)
                </div>

                {groupedData.departments.map((dept) => (
                  <div key={dept.department} style={{ display: 'grid', gap: '0.65rem' }}>
                    <div style={{ fontWeight: 700, color: 'var(--accent-primary)', fontSize: '0.95rem' }}>
                      {dept.department} — {dept.departmentName}
                    </div>

                    {dept.semesters.map((sem) => (
                      <div key={sem.semester} style={{ paddingInlineStart: '0.5rem', display: 'grid', gap: '0.55rem' }}>
                        <div className="badge badge-navy" style={{ width: 'fit-content' }}>
                          Semester {sem.semester}
                        </div>

                        {sem.labs.map((lab) => (
                          <div key={`${lab.labName}-${lab.subjectCode}`} style={{ display: 'grid', gap: '0.3rem', paddingInlineStart: '0.45rem' }}>
                            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                              {lab.labName} <span className="mono" style={{ color: 'var(--text-muted)' }}>({lab.subjectCode})</span>
                            </div>
                            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '0.25rem' }}>
                              {lab.experiments.map((exp) => {
                                const isActive = selectedExp?.id === exp.id;
                                return (
                                  <li key={exp.id}>
                                    <button
                                      type="button"
                                      className={`btn ${isActive ? 'btn-primary' : 'btn-ghost'}`}
                                      style={{
                                        width: '100%',
                                        justifyContent: 'flex-start',
                                        minBlockSize: 36,
                                        padding: '0.35rem 0.65rem',
                                        fontSize: '0.82rem',
                                        textAlign: 'left'
                                      }}
                                      onClick={() => handleSelectExperiment(lab, exp)}
                                    >
                                      <span>Exp {exp.experimentNumber}: {exp.experimentTitle}</span>
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}
              </aside>

              {/* Right Panel: Selected Experiment Details */}
              <div className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gap: '1.15rem' }}>
                {!selectedExp ? (
                  <p style={{ color: 'var(--text-muted)' }}>Select an experiment on the left to inspect aim, algorithm, code, viva questions, and attachments.</p>
                ) : (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.8rem' }}>
                      <div>
                        <span className="badge badge-cyan mono" style={{ marginBlockEnd: '0.4rem' }}>
                          {selectedExp.department} • Sem {selectedExp.semester} • {selectedExp.labName} ({selectedExp.subjectCode})
                        </span>
                        <h2 style={{ fontSize: '1.45rem' }}>
                          Experiment {selectedExp.experimentNumber}: {selectedExp.experimentTitle}
                        </h2>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBlockStart: '0.25rem' }}>
                          {selectedExp.manualType} • Shared by <strong>{selectedExp.uploader?.name}</strong> ({selectedExp.uploader?.usn})
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={currentCourseIdx <= 0}
                          style={{ minBlockSize: 36, padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
                          onClick={() => stepExperiment(-1)}
                        >
                          <ChevronLeft size={15} aria-hidden="true" />
                          <span>Prev Exp</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={currentCourseIdx < 0 || currentCourseIdx >= selectedCourseExps.length - 1}
                          style={{ minBlockSize: 36, padding: '0.35rem 0.65rem', fontSize: '0.82rem' }}
                          onClick={() => stepExperiment(1)}
                        >
                          <span>Next Exp</span>
                          <ChevronRight size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Action Toolbar */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                      {selectedExp.hasAttachment && selectedExp.previewSupported && (
                        <button type="button" className="btn btn-primary" onClick={() => handlePreviewAttachment(selectedExp)}>
                          <Eye size={15} aria-hidden="true" />
                          <span>Preview {selectedExp.originalFileName}</span>
                        </button>
                      )}
                      {selectedExp.hasAttachment && (
                        <button type="button" className="btn btn-cyan" onClick={() => handleDownloadAttachment(selectedExp)}>
                          <Download size={15} aria-hidden="true" />
                          <span>Download PDF / File</span>
                        </button>
                      )}
                      <button type="button" className="btn btn-ghost" onClick={() => handleExportSummary(selectedExp)}>
                        <Download size={15} aria-hidden="true" />
                        <span>Download Experiment Sheet (.txt)</span>
                      </button>
                      {user && (user.id === selectedExp.uploader?.id || user.role === 'ADMIN') && (
                        <button type="button" className="btn btn-danger" onClick={() => handleDeleteLabManual(selectedExp)}>
                          <Trash2 size={15} aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>

                    {/* Structured Experiment Sections */}
                    <div className="glass-card" style={{ padding: '1rem', display: 'grid', gap: '0.4rem' }}>
                      <h3 style={{ fontSize: '0.96rem', color: 'var(--accent-indigo)' }}>Aim</h3>
                      <p style={{ whiteSpace: 'pre-wrap' }}>{selectedExp.aim}</p>
                    </div>

                    <div className="glass-card" style={{ padding: '1rem', display: 'grid', gap: '0.4rem' }}>
                      <h3 style={{ fontSize: '0.96rem', color: 'var(--accent-indigo)' }}>Required Software / Tools</h3>
                      <p style={{ whiteSpace: 'pre-wrap' }}>{selectedExp.requiredTools}</p>
                    </div>

                    <div className="glass-card" style={{ padding: '1rem', display: 'grid', gap: '0.4rem' }}>
                      <h3 style={{ fontSize: '0.96rem', color: 'var(--accent-indigo)' }}>Algorithm / Procedure</h3>
                      <p style={{ whiteSpace: 'pre-wrap' }}>{selectedExp.algorithmProcedure}</p>
                    </div>

                    {selectedExp.programCode && (
                      <div className="glass-card" style={{ padding: '1rem', display: 'grid', gap: '0.6rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h3 style={{ fontSize: '0.96rem', color: 'var(--accent-indigo)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Code2 size={16} aria-hidden="true" />
                            <span>Program Source Code</span>
                          </h3>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            style={{ minBlockSize: 32, padding: '0.25rem 0.65rem', fontSize: '0.78rem' }}
                            onClick={() => handleCopyCode(selectedExp.programCode)}
                          >
                            <Copy size={13} aria-hidden="true" />
                            <span>Copy</span>
                          </button>
                        </div>
                        <pre className="mono" style={{ margin: 0, padding: '0.9rem', borderRadius: '10px', background: '#0B1F3A', color: '#E2E8F0', fontSize: '0.82rem', overflowX: 'auto' }}>
                          {selectedExp.programCode}
                        </pre>
                      </div>
                    )}

                    {selectedExp.expectedOutput && (
                      <div className="glass-card" style={{ padding: '1rem', display: 'grid', gap: '0.4rem' }}>
                        <h3 style={{ fontSize: '0.96rem', color: 'var(--accent-emerald)' }}>Expected Output</h3>
                        <pre className="mono" style={{ margin: 0, padding: '0.75rem', borderRadius: '8px', background: 'var(--surface-muted)', border: '1px solid var(--border-subtle)', fontSize: '0.82rem', overflowX: 'auto' }}>
                          {selectedExp.expectedOutput}
                        </pre>
                      </div>
                    )}

                    {(selectedExp.explanation || selectedExp.importantObservations) && (
                      <div className="glass-card" style={{ padding: '1rem', display: 'grid', gap: '0.75rem' }}>
                        {selectedExp.explanation && (
                          <div>
                            <h3 style={{ fontSize: '0.96rem', color: 'var(--accent-indigo)', marginBlockEnd: '0.25rem' }}>Explanation</h3>
                            <p style={{ whiteSpace: 'pre-wrap' }}>{selectedExp.explanation}</p>
                          </div>
                        )}
                        {selectedExp.importantObservations && (
                          <div>
                            <h3 style={{ fontSize: '0.96rem', color: 'var(--accent-amber)', marginBlockEnd: '0.25rem' }}>Important Observations</h3>
                            <p style={{ whiteSpace: 'pre-wrap' }}>{selectedExp.importantObservations}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {selectedExp.vivaQuestions && (
                      <div className="glass-card" style={{ padding: '1rem', display: 'grid', gap: '0.4rem' }}>
                        <h3 style={{ fontSize: '0.96rem', color: 'var(--accent-primary)' }}>Viva Questions &amp; Prep</h3>
                        <p style={{ whiteSpace: 'pre-wrap' }}>{selectedExp.vivaQuestions}</p>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* TAB 2: UPLOAD LAB MANUAL / EXPERIMENT */}
      {activeTab === 'upload' && (
        !user ? (
          <div className="glass-panel" style={{ padding: '2.25rem', textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
            <h2 style={{ fontSize: '1.3rem' }}>Sign In to Upload Lab Manuals</h2>
            <p style={{ color: 'var(--text-secondary)' }}>Sign in with your SMVITM USN to contribute experiment procedures, code, observations, or lab records.</p>
            <Link to="/auth" className="btn btn-primary">Student Login</Link>
          </div>
        ) : (
          <form className="glass-panel form-grid" style={{ padding: '1.65rem', maxWidth: '920px' }} onSubmit={handleUploadSubmit}>
            <h2 style={{ fontSize: '1.3rem' }}>Add Lab Manual / Practical Experiment</h2>

            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="lm-up-dept">1. Department</label>
                <select
                  id="lm-up-dept"
                  className="select-control"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                >
                  {(departments.length > 0
                    ? departments
                    : [{ code: user.department, name: user.departmentName || user.department }]
                  ).map((d) => (
                    <option key={d.code} value={d.code}>{d.name} ({d.code})</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="lm-up-sem">2. Semester</label>
                <select
                  id="lm-up-sem"
                  className="select-control"
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>Semester {s}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="lm-up-type">Resource Category</label>
                <select
                  id="lm-up-type"
                  className="select-control"
                  value={form.manualType}
                  onChange={(e) => setForm({ ...form, manualType: e.target.value })}
                >
                  {MANUAL_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="lm-up-lab">3. Subject / Lab Name</label>
                <input
                  id="lm-up-lab"
                  type="text"
                  className="input-control"
                  required
                  placeholder="e.g. Java Programming Lab"
                  value={form.labName}
                  onChange={(e) => setForm({ ...form, labName: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="lm-up-code">4. Subject Code</label>
                <input
                  id="lm-up-code"
                  type="text"
                  className="input-control mono"
                  required
                  placeholder="e.g. BCSL306A"
                  value={form.subjectCode}
                  onChange={(e) => setForm({ ...form, subjectCode: e.target.value.toUpperCase() })}
                />
              </div>

              <div className="field">
                <label htmlFor="lm-up-expno">5. Experiment Number</label>
                <input
                  id="lm-up-expno"
                  type="number"
                  min={1}
                  max={200}
                  className="input-control"
                  required
                  value={form.experimentNumber}
                  onChange={(e) => setForm({ ...form, experimentNumber: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="lm-up-title">6. Experiment Title</label>
              <input
                id="lm-up-title"
                type="text"
                className="input-control"
                required
                placeholder="e.g. Matrix Addition Using 2D Arrays in Java"
                value={form.experimentTitle}
                onChange={(e) => setForm({ ...form, experimentTitle: e.target.value })}
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="lm-up-aim">7. Aim</label>
                <textarea
                  id="lm-up-aim"
                  className="textarea-control"
                  required
                  placeholder="Objective of this experiment..."
                  value={form.aim}
                  onChange={(e) => setForm({ ...form, aim: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="lm-up-tools">8. Required Software / Tools</label>
                <textarea
                  id="lm-up-tools"
                  className="textarea-control"
                  required
                  placeholder="e.g. JDK 21, IntelliJ IDEA / Eclipse, Oscilloscope..."
                  value={form.requiredTools}
                  onChange={(e) => setForm({ ...form, requiredTools: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="lm-up-algo">9. Algorithm / Procedure</label>
              <textarea
                id="lm-up-algo"
                className="textarea-control"
                required
                placeholder="Step-by-step algorithm or lab procedure..."
                value={form.algorithmProcedure}
                onChange={(e) => setForm({ ...form, algorithmProcedure: e.target.value })}
              />
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="lm-up-prog">10. Program Code (Optional)</label>
                <textarea
                  id="lm-up-prog"
                  className="textarea-control mono"
                  placeholder="Optional Java / C / Python program code..."
                  value={form.programCode}
                  onChange={(e) => setForm({ ...form, programCode: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="lm-up-out">11. Expected Output</label>
                <textarea
                  id="lm-up-out"
                  className="textarea-control mono"
                  placeholder="Sample terminal output, truth table, or plot notes..."
                  value={form.expectedOutput}
                  onChange={(e) => setForm({ ...form, expectedOutput: e.target.value })}
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="lm-up-exp">12. Explanation</label>
                <textarea
                  id="lm-up-exp"
                  className="textarea-control"
                  placeholder="Concept walkthrough, formulas, and logic summary..."
                  value={form.explanation}
                  onChange={(e) => setForm({ ...form, explanation: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="lm-up-obs">Important Observations</label>
                <textarea
                  id="lm-up-obs"
                  className="textarea-control"
                  placeholder="Key edge cases, precision errors, or circuit cautions..."
                  value={form.importantObservations}
                  onChange={(e) => setForm({ ...form, importantObservations: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="lm-up-viva">13. Viva Questions</label>
              <textarea
                id="lm-up-viva"
                className="textarea-control"
                placeholder="Important viva questions and brief answers..."
                value={form.vivaQuestions}
                onChange={(e) => setForm({ ...form, vivaQuestions: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="lm-up-file">14. Uploaded PDF / Lab Record Document (Optional — PDF, DOC, DOCX, PPT, Image, ZIP, TXT)</label>
              <input
                ref={fileInputRef}
                id="lm-up-file"
                type="file"
                accept={ACCEPTED_LAB_FILES}
                className="input-control"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
            </div>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
              <input
                type="checkbox"
                checked={form.publiclyShared}
                onChange={(e) => setForm({ ...form, publiclyShared: e.target.checked })}
              />
              <span>Allow students from other departments (with cross-department browsing enabled) to view this lab manual</span>
            </label>

            <button type="submit" className="btn btn-cyan" disabled={uploading}>
              <Upload size={16} aria-hidden="true" />
              <span>{uploading ? 'Saving Lab Manual...' : 'Publish Experiment Guide'}</span>
            </button>
          </form>
        )
      )}

      {/* Preview Dialog for Attached Lab PDFs / Images / Text */}
      <dialog
        ref={previewDialogRef}
        className="cr-dialog"
        style={{ inlineSize: 'min(940px, calc(100dvw - 2rem))', maxBlockSize: 'calc(100dvh - 2rem)' }}
        onClose={closePreview}
      >
        <div className="dialog-body" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
              padding: '1rem 1.35rem',
              background: '#0B1F3A',
              color: '#FFFFFF'
            }}
          >
            <div>
              <span className="badge badge-emerald" style={{ marginBlockEnd: '0.35rem' }}>Lab Document &amp; PDF Viewer</span>
              <h2 style={{ fontSize: '1.15rem', color: '#FFFFFF' }}>{previewState?.title || 'Lab Attachment Preview'}</h2>
              <div className="mono" style={{ fontSize: '0.78rem', color: '#BFDBFE' }}>{previewState?.fileName}</div>
            </div>
            <button type="button" className="btn btn-primary" aria-label="Close preview" onClick={closePreview} style={{ flexShrink: 0 }}>
              <X size={18} aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>

          <div style={{ padding: '1.15rem 1.35rem 1.35rem' }}>
            {previewState?.isPdf && (
              <iframe
                title={previewState.title}
                src={previewState.url}
                style={{ width: '100%', height: '68vh', border: '1px solid var(--border-strong)', borderRadius: '10px', background: '#F2F7FC' }}
              />
            )}

            {previewState?.isImage && (
              <img
                src={previewState.url}
                alt={previewState.title}
                style={{ maxWidth: '100%', maxHeight: '68vh', objectFit: 'contain', marginInline: 'auto', display: 'block', borderRadius: '10px' }}
              />
            )}

            {previewState?.textPreview != null && (
              <pre className="mono" style={{ margin: 0, padding: '1rem', borderRadius: '10px', background: '#0B1F3A', color: '#E2E8F0', maxHeight: '68vh', overflow: 'auto' }}>
                {previewState.textPreview}
              </pre>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
