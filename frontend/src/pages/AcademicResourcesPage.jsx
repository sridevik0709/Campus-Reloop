import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  BookOpenCheck,
  Download,
  Eye,
  FileText,
  Flag,
  FolderArchive,
  FolderTree,
  Printer,
  Search,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Scene3DFallback, TiltCard } from '../components/Card3D';

const AcademicObject3D = lazy(() => import('../3d/AcademicObject3D'));

const RESOURCE_CATEGORIES = [
  { value: 'CLASS_NOTES', label: 'Class Notes' },
  { value: 'LECTURER_NOTES', label: 'Lecturer Notes' },
  { value: 'LECTURE_PDFS', label: 'Lecture PDFs' },
  { value: 'QUESTION_BANKS', label: 'Question Banks' },
  { value: 'PREVIOUS_YEAR_PAPERS', label: 'Previous Year Question Papers' },
  { value: 'ASSIGNMENTS', label: 'Assignments' },
  { value: 'IMPORTANT_QUESTIONS', label: 'Important Questions' },
  { value: 'STUDY_MATERIALS', label: 'Study Materials' },
  { value: 'REFERENCE_BOOKS', label: 'Reference Books' },
  { value: 'OTHER_RESOURCES', label: 'Other Resources' }
];

const ACCEPTED_FILES = '.pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.gif,.zip';

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AcademicResourcesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('library'); // 'library' | 'archive' | 'upload'
  const [departments, setDepartments] = useState([]);
  const [resources, setResources] = useState([]);
  const [archiveData, setArchiveData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Library Filters
  const [filters, setFilters] = useState({
    search: '',
    department: user?.department || 'ALL',
    semester: '',
    academicBatch: '',
    resourceType: 'ALL',
    bookmarkedOnly: false,
    sort: 'newest'
  });

  // Archive Batch Selector & Filters
  const [selectedArchiveYear, setSelectedArchiveYear] = useState('ALL');

  // Upload Form
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    department: user?.department || 'AIDS',
    semester: user?.semester || 3,
    subject: '',
    subjectCode: '',
    academicBatch: user?.admissionYear || 2025,
    resourceType: 'CLASS_NOTES',
    publiclyShared: false,
    authorizationConfirmed: false
  });

  // Preview Modal Dialog
  const previewDialogRef = useRef(null);
  const [previewState, setPreviewState] = useState(null); // { title, url, isPdf, isImage, fileName }

  // Report Modal Dialog
  const reportDialogRef = useRef(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportForm, setReportForm] = useState({
    reason: 'Incorrect or outdated syllabus',
    details: ''
  });
  const [submittingReport, setSubmittingReport] = useState(false);

  const loadLibrary = async (activeFilters = filters) => {
    setLoading(true);
    setError('');
    try {
      const [resList, archive] = await Promise.all([
        api.listResources({
          ...activeFilters,
          department:
            activeFilters.department === 'ALL'
              ? undefined
              : activeFilters.department,
          bookmarkedOnly: activeFilters.bookmarkedOnly ? 'true' : undefined
        }),
        api.getSeniorArchive({
          department:
            activeFilters.department === 'ALL'
              ? undefined
              : activeFilters.department,
          semester: activeFilters.semester || undefined,
          subject: activeFilters.search || undefined
        })
      ]);
      setResources(resList);
      setArchiveData(archive);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Academic Resources & Senior Archive | Campus ReLoop';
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
      setUploadForm((prev) => ({
        ...prev,
        department: user.department || prev.department,
        semester: user.semester || prev.semester,
        academicBatch: user.admissionYear || prev.academicBatch
      }));
    }
    loadLibrary(nextFilters);
  }, [user?.id, user?.department, user?.allowCrossDepartmentFeed]);

  // Cleanup Blob URL on unmount
  useEffect(() => {
    return () => {
      if (previewState?.url) {
        URL.revokeObjectURL(previewState.url);
      }
    };
  }, [previewState]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    loadLibrary(filters);
  };

  const handleResetFilters = () => {
    const clean = {
      search: '',
      department: user?.department && !user?.allowCrossDepartmentFeed ? user.department : 'ALL',
      semester: '',
      academicBatch: '',
      resourceType: 'ALL',
      bookmarkedOnly: false,
      sort: 'newest'
    };
    setFilters(clean);
    loadLibrary(clean);
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast('Please select a PDF, DOC, DOCX, PPT, PPTX, Image, or ZIP file to upload.', 'error');
      return;
    }
    if (!uploadForm.authorizationConfirmed) {
      showToast('Please confirm you are authorized to distribute this material.', 'error');
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('title', uploadForm.title.trim());
      fd.append('description', uploadForm.description.trim());
      fd.append('department', uploadForm.department);
      fd.append('semester', String(uploadForm.semester));
      fd.append('subject', uploadForm.subject.trim());
      fd.append('subjectCode', uploadForm.subjectCode.trim().toUpperCase());
      fd.append('academicBatch', String(uploadForm.academicBatch));
      fd.append('resourceType', uploadForm.resourceType);
      fd.append('publiclyShared', String(uploadForm.publiclyShared));
      fd.append('authorizationConfirmed', String(uploadForm.authorizationConfirmed));
      fd.append('file', selectedFile);

      const created = await api.uploadResource(fd);
      showToast(`Uploaded "${created.title}" to ${created.department} (${created.academicBatch} Batch)!`, 'success');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadForm((prev) => ({
        ...prev,
        title: '',
        description: '',
        subject: '',
        subjectCode: '',
        authorizationConfirmed: false
      }));
      setActiveTab('library');
      await loadLibrary(filters);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (resItem) => {
    try {
      const blob = await api.fetchResourceBlob(resItem.id, 'download');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = resItem.originalFileName || `resource_${resItem.id}.${resItem.fileExtension}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Downloaded "${resItem.originalFileName}".`, 'success');
      loadLibrary(filters);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePreview = async (resItem, triggerPrint = false) => {
    if (!resItem.previewSupported) {
      showToast('Inline preview is available for PDFs and images. Downloading file instead.', 'info');
      await handleDownload(resItem);
      return;
    }
    try {
      const blob = await api.fetchResourceBlob(resItem.id, 'preview');
      const url = URL.createObjectURL(blob);
      const ext = (resItem.fileExtension || '').toLowerCase();
      setPreviewState({
        title: resItem.title,
        fileName: resItem.originalFileName,
        url,
        isPdf: ext === 'pdf',
        isImage: ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)
      });
      previewDialogRef.current?.showModal();
      if (triggerPrint) {
        setTimeout(() => {
          handlePrintPreview();
        }, 450);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handlePrintPreview = () => {
    try {
      const frame = previewDialogRef.current?.querySelector('iframe');
      if (frame?.contentWindow) {
        frame.contentWindow.focus();
        frame.contentWindow.print();
        return;
      }
    } catch {
      // Fallback to browser window print if iframe context blocks direct print call
    }
    window.print();
  };

  const closePreview = () => {
    previewDialogRef.current?.close();
    if (previewState?.url) {
      URL.revokeObjectURL(previewState.url);
    }
    setPreviewState(null);
  };

  const handleToggleBookmark = async (resItem) => {
    if (!user) {
      showToast('Sign in to bookmark study resources.', 'error');
      return;
    }
    try {
      const res = await api.toggleResourceBookmark(resItem.id);
      setResources((prev) =>
        prev.map((item) =>
          item.id === resItem.id
            ? { ...item, bookmarkedByMe: res.bookmarked, bookmarkCount: res.totalBookmarks }
            : item
        )
      );
      showToast(res.bookmarked ? 'Resource bookmarked.' : 'Bookmark removed.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openReportModal = (resItem) => {
    if (!user) {
      showToast('Sign in to report inaccurate or inappropriate resources.', 'error');
      return;
    }
    setReportTarget(resItem);
    setReportForm({ reason: 'Incorrect or outdated syllabus', details: '' });
    reportDialogRef.current?.showModal();
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportTarget) return;
    setSubmittingReport(true);
    try {
      await api.reportResource(reportTarget.id, reportForm);
      reportDialogRef.current?.close();
      showToast('Thank you. Your report has been logged for review.', 'info');
      await loadLibrary(filters);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleDeleteResource = async (resItem) => {
    try {
      await api.deleteResource(resItem.id);
      showToast(`Deleted "${resItem.title}".`, 'info');
      await loadLibrary(filters);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const renderResourceCard = (resItem) => {
    const canDelete = user && (user.id === resItem.uploader?.id || user.role === 'ADMIN');
    return (
      <TiltCard key={resItem.id} maxTilt={2.4} style={{ padding: '1.25rem', display: 'grid', gap: '0.8rem', alignContent: 'space-between' }}>
        <div style={{ display: 'grid', gap: '0.45rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
            <span className="badge badge-navy">{resItem.resourceTypeLabel}</span>
            <span className="badge badge-cyan mono">
              {resItem.department} • Sem {resItem.semester} • {resItem.academicBatch} Batch
            </span>
          </div>

          <h3 style={{ fontSize: '1.08rem', lineHeight: 1.3 }}>{resItem.title}</h3>

          <div style={{ fontSize: '0.84rem', color: 'var(--accent-indigo)', fontWeight: 600 }}>
            {resItem.subject} <span className="mono">({resItem.subjectCode})</span>
          </div>

          {resItem.description && (
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{resItem.description}</p>
          )}
        </div>

        <div style={{ display: 'grid', gap: '0.7rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.5rem',
              padding: '0.6rem 0.75rem',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--surface-muted)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.78rem',
              color: 'var(--text-secondary)'
            }}
          >
            <span>
              Uploaded by <strong>{resItem.uploader?.name}</strong> ({resItem.uploader?.usn})
            </span>
            <span className="mono">
              .{resItem.fileExtension?.toUpperCase()} • {formatFileSize(resItem.fileSizeBytes)} • {resItem.downloadCount} downloads
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {resItem.previewSupported && (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ minBlockSize: 36, padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                    onClick={() => handlePreview(resItem, false)}
                  >
                    <Eye size={14} aria-hidden="true" />
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ minBlockSize: 36, padding: '0.35rem 0.7rem', fontSize: '0.82rem' }}
                    title="Preview and print document"
                    onClick={() => handlePreview(resItem, true)}
                  >
                    <Printer size={14} aria-hidden="true" />
                    <span>Print</span>
                  </button>
                </>
              )}
              <button
                type="button"
                className="btn btn-cyan"
                style={{ minBlockSize: 36, padding: '0.35rem 0.75rem', fontSize: '0.82rem' }}
                onClick={() => handleDownload(resItem)}
              >
                <Download size={14} aria-hidden="true" />
                <span>Download</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              <button
                type="button"
                className={`btn ${resItem.bookmarkedByMe ? 'btn-emerald' : 'btn-ghost'}`}
                style={{ minBlockSize: 36, padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                aria-pressed={resItem.bookmarkedByMe}
                title="Bookmark resource"
                onClick={() => handleToggleBookmark(resItem)}
              >
                {resItem.bookmarkedByMe ? <BookmarkCheck size={14} aria-hidden="true" /> : <Bookmark size={14} aria-hidden="true" />}
                <span>{resItem.bookmarkCount}</span>
              </button>

              <button
                type="button"
                className="btn btn-ghost"
                style={{ minBlockSize: 36, padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                title="Report inaccurate or inappropriate resource"
                onClick={() => openReportModal(resItem)}
              >
                <Flag size={14} aria-hidden="true" />
                <span>Report</span>
              </button>

              {canDelete && (
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ minBlockSize: 36, padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                  title="Delete uploaded resource"
                  onClick={() => handleDeleteResource(resItem)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </TiltCard>
    );
  };

  return (
    <div style={{ display: 'grid', gap: '1.6rem' }}>
      <section
        className="glass-panel"
        style={{
          padding: '1.45rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
          gap: '1.35rem',
          alignItems: 'center'
        }}
      >
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          <span className="badge badge-emerald" style={{ width: 'fit-content' }}>
            <BookOpenCheck size={13} aria-hidden="true" /> SMVITM Bantakal Digital Resource Library
          </span>
          <h1 className="page-title">Academic Resources &amp; Senior Archive</h1>
          <p className="page-subtitle">
            Department-wise class notes, lecturer PDFs, question banks, previous papers, and 5-year senior batch archive.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBlockStart: '0.2rem' }}>
            <button
              type="button"
              className={`btn ${activeTab === 'library' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setActiveTab('library')}
            >
              <FileText size={16} aria-hidden="true" />
              <span>Resource Library</span>
            </button>
            <button
              type="button"
              className={`btn ${activeTab === 'archive' ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setActiveTab('archive')}
            >
              <FolderArchive size={16} aria-hidden="true" />
              <span>Senior Resource Archive</span>
            </button>
            <button
              type="button"
              className={`btn ${activeTab === 'upload' ? 'btn-cyan' : 'btn-ghost'}`}
              onClick={() => setActiveTab('upload')}
            >
              <Upload size={16} aria-hidden="true" />
              <span>Upload Resource</span>
            </button>
          </div>
        </div>

        <Suspense fallback={<Scene3DFallback height={210} label="Loading 3D Books & Document Stack..." />}>
          <AcademicObject3D
            itemType="DOCUMENTS"
            height={210}
            fallbackImage="/assets/reference-book-card.svg"
            label="3D Academic Books and Document Archive Illustration"
          />
        </Suspense>
      </section>

      {/* Department Connection Scope Notice */}
      {user ? (
        <div
          className="glass-card mint-highlight"
          style={{
            padding: '0.85rem 1.1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.65rem'
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem' }}>
            <FolderTree size={16} aria-hidden="true" />
            <span>
              <strong>Connected Feed:</strong>{' '}
              {user.allowCrossDepartmentFeed
                ? `${user.department} + Publicly Shared Cross-Department Materials`
                : `${user.departmentName || user.department} (${user.department}) Only`}
            </span>
          </div>
          <Link to="/settings" style={{ fontSize: '0.84rem', fontWeight: 600 }}>Manage visibility settings</Link>
        </div>
      ) : (
        <div className="glass-card" style={{ padding: '0.9rem 1.1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
          <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Showing publicly shared documents. Sign in with your SMVITM USN to access your full department library and upload materials.
          </span>
          <Link to="/auth" className="btn btn-primary" style={{ minBlockSize: 36, fontSize: '0.84rem' }}>Student Login</Link>
        </div>
      )}

      {error && (
        <div role="alert" className="alert-error">
          <span>{error}</span>
        </div>
      )}

      {/* TAB 1: RESOURCE LIBRARY */}
      {activeTab === 'library' && (
        <>
          <search>
            <form className="glass-panel" style={{ padding: '1.25rem', display: 'grid', gap: '1rem' }} onSubmit={handleFilterSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.85rem' }}>
                <div className="field">
                  <label htmlFor="ar-search">Subject, Code, or Title</label>
                  <input
                    id="ar-search"
                    type="search"
                    className="input-control"
                    placeholder="e.g. Data Structures, BAD304..."
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="ar-dept">Department</label>
                  <select
                    id="ar-dept"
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
                  <label htmlFor="ar-sem">Semester</label>
                  <select
                    id="ar-sem"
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

                <div className="field">
                  <label htmlFor="ar-batch">Academic Year / Batch</label>
                  <input
                    id="ar-batch"
                    type="number"
                    min={2015}
                    max={2035}
                    placeholder="e.g. 2024"
                    className="input-control"
                    value={filters.academicBatch}
                    onChange={(e) => setFilters({ ...filters, academicBatch: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor="ar-type">Resource Category</label>
                  <select
                    id="ar-type"
                    className="select-control"
                    value={filters.resourceType}
                    onChange={(e) => setFilters({ ...filters, resourceType: e.target.value })}
                  >
                    <option value="ALL">All Categories</option>
                    {RESOURCE_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="ar-sort">Sort By</label>
                  <select
                    id="ar-sort"
                    className="select-control"
                    value={filters.sort}
                    onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
                  >
                    <option value="newest">Latest Uploads</option>
                    <option value="downloads">Most Downloaded</option>
                    <option value="title_asc">Title (A–Z)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                {user ? (
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                    <input
                      type="checkbox"
                      checked={filters.bookmarkedOnly}
                      onChange={(e) => setFilters({ ...filters, bookmarkedOnly: e.target.checked })}
                    />
                    <span>Bookmarked resources only</span>
                  </label>
                ) : <span />}

                <div style={{ display: 'flex', gap: '0.6rem' }}>
                  <button type="button" className="btn btn-ghost" onClick={handleResetFilters}>Reset</button>
                  <button type="submit" className="btn btn-primary">
                    <Search size={15} aria-hidden="true" />
                    <span>Filter Library</span>
                  </button>
                </div>
              </div>
            </form>
          </search>

          {loading ? (
            <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>Loading academic resource library...</div>
          ) : resources.length === 0 ? (
            <div className="glass-panel" style={{ padding: '2.25rem', textAlign: 'center', display: 'grid', gap: '0.9rem', justifyItems: 'center' }}>
              <FolderArchive size={30} color="#047857" aria-hidden="true" />
              <h2 style={{ fontSize: '1.25rem' }}>No uploaded academic resources match your filters yet</h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '52ch' }}>
                Only genuine student and faculty-shared study materials uploaded to Campus ReLoop appear here.
              </p>
              <button type="button" className="btn btn-cyan" onClick={() => setActiveTab('upload')}>
                <Upload size={16} aria-hidden="true" />
                <span>Share First Study Resource</span>
              </button>
            </div>
          ) : (
            <div className="cards-grid">
              {resources.map(renderResourceCard)}
            </div>
          )}
        </>
      )}

      {/* TAB 2: FIVE-YEAR SENIOR RESOURCE ARCHIVE */}
      {activeTab === 'archive' && (
        <section style={{ display: 'grid', gap: '1.25rem' }}>
          <div className="glass-panel" style={{ padding: '1.35rem', display: 'grid', gap: '0.9rem' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <FolderArchive size={20} color="#047857" aria-hidden="true" />
                <span>Senior Resource Archive (Batch-Wise Preservation)</span>
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBlockStart: '0.25rem' }}>
                Organized by <strong>Department → Admission Year → Semester → Subject → Resource</strong>. Only actual uploaded materials are listed.
              </p>
            </div>

            {archiveData?.batchYears && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                <button
                  type="button"
                  className={`btn ${selectedArchiveYear === 'ALL' ? 'btn-primary' : 'btn-ghost'}`}
                  style={{ minBlockSize: 36, padding: '0.35rem 0.75rem', fontSize: '0.84rem' }}
                  onClick={() => setSelectedArchiveYear('ALL')}
                >
                  All Batches ({archiveData.batchYears[archiveData.batchYears.length - 1]}–{archiveData.batchYears[0]})
                </button>
                {archiveData.batchYears.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    className={`btn ${String(selectedArchiveYear) === String(yr) ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ minBlockSize: 36, padding: '0.35rem 0.75rem', fontSize: '0.84rem' }}
                    onClick={() => setSelectedArchiveYear(String(yr))}
                  >
                    {yr} Batch
                  </button>
                ))}
              </div>
            )}
          </div>

          {!archiveData?.departments || archiveData.departments.length === 0 ? (
            <div className="glass-card" style={{ padding: '1.5rem', color: 'var(--text-secondary)' }}>
              No accessible department archive data yet.
            </div>
          ) : (
            archiveData.departments.map((dept) => (
              <div key={dept.code} className="glass-panel" style={{ padding: '1.35rem', display: 'grid', gap: '1.1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <h3 style={{ fontSize: '1.15rem', color: 'var(--accent-primary)' }}>
                    {dept.name} ({dept.code})
                  </h3>
                  <span className="badge badge-emerald">{dept.totalResources} archived uploads</span>
                </div>

                <div style={{ display: 'grid', gap: '0.9rem' }}>
                  {dept.batches
                    .filter((b) => selectedArchiveYear === 'ALL' || String(b.academicBatch) === String(selectedArchiveYear))
                    .map((batch) => (
                      <div
                        key={batch.academicBatch}
                        className="glass-card"
                        style={{ padding: '1rem', display: 'grid', gap: '0.75rem', background: 'var(--surface-muted)' }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                          <strong style={{ fontSize: '1rem' }}>{batch.label}</strong>
                          <span className={`badge ${batch.resourceCount > 0 ? 'badge-emerald' : 'badge-amber'}`}>
                            {batch.resourceCount} {batch.resourceCount === 1 ? 'document' : 'documents'}
                          </span>
                        </div>

                        {batch.resourceCount === 0 ? (
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                            {batch.emptyMessage || 'No resources have been uploaded for this batch yet.'}
                          </p>
                        ) : (
                          batch.semesters.map((sem) => (
                            <div key={sem.semester} style={{ paddingInlineStart: '0.75rem', display: 'grid', gap: '0.65rem' }}>
                              <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--accent-indigo)' }}>
                                Semester {sem.semester} ({sem.resourceCount})
                              </div>

                              {sem.subjects.map((subj) => (
                                <div key={subj.subjectLabel} style={{ display: 'grid', gap: '0.55rem' }}>
                                  <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                                    {subj.subjectLabel}
                                  </div>
                                  <div className="cards-grid">
                                    {subj.resources.map(renderResourceCard)}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ))
                        )}
                      </div>
                    ))}
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB 3: UPLOAD RESOURCE */}
      {activeTab === 'upload' && (
        !user ? (
          <div className="glass-panel" style={{ padding: '2.25rem', textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
            <h2 style={{ fontSize: '1.3rem' }}>Sign In Required to Upload Resources</h2>
            <p style={{ color: 'var(--text-secondary)' }}>Sign in with your SMVITM USN so uploaded study materials record your verified department and batch.</p>
            <Link to="/auth" className="btn btn-primary">Student Login</Link>
          </div>
        ) : (
          <form className="glass-panel form-grid" style={{ padding: '1.65rem', maxWidth: '880px' }} onSubmit={handleUploadSubmit}>
            <h2 style={{ fontSize: '1.3rem' }}>Share Study Material or Lecturer-Provided Notes</h2>

            <div
              role="note"
              style={{
                display: 'flex',
                gap: '0.7rem',
                alignItems: 'flex-start',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(245, 158, 11, 0.16)',
                border: '1px solid rgba(245, 158, 11, 0.36)',
                color: 'var(--accent-amber)',
                fontSize: '0.86rem'
              }}
            >
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} aria-hidden="true" />
              <div>
                <strong>Authorized Educational Sharing Reminder:</strong> You may share personal class notes, previous question papers, and lecturer-provided PDFs/slides — please upload <strong>only materials you are authorized to distribute</strong> for campus learning.
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="up-title">Resource Title</label>
                <input
                  id="up-title"
                  type="text"
                  className="input-control"
                  required
                  minLength={3}
                  placeholder="e.g. DSA Module 1 & 2 Complete Lecturer Notes"
                  value={uploadForm.title}
                  onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="up-type">Resource Category</label>
                <select
                  id="up-type"
                  className="select-control"
                  value={uploadForm.resourceType}
                  onChange={(e) => setUploadForm({ ...uploadForm, resourceType: e.target.value })}
                >
                  {RESOURCE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="up-subject">Subject Name</label>
                <input
                  id="up-subject"
                  type="text"
                  className="input-control"
                  required
                  placeholder="e.g. Object Oriented Programming with Java"
                  value={uploadForm.subject}
                  onChange={(e) => setUploadForm({ ...uploadForm, subject: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="up-code">Subject Code</label>
                <input
                  id="up-code"
                  type="text"
                  className="input-control mono"
                  required
                  placeholder="e.g. BCS306A"
                  value={uploadForm.subjectCode}
                  onChange={(e) => setUploadForm({ ...uploadForm, subjectCode: e.target.value.toUpperCase() })}
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="field">
                <label htmlFor="up-dept">Department</label>
                <select
                  id="up-dept"
                  className="select-control"
                  value={uploadForm.department}
                  onChange={(e) => setUploadForm({ ...uploadForm, department: e.target.value })}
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
                <label htmlFor="up-sem">Semester</label>
                <select
                  id="up-sem"
                  className="select-control"
                  value={uploadForm.semester}
                  onChange={(e) => setUploadForm({ ...uploadForm, semester: Number(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>Semester {s}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="up-batch">Academic Year / Batch</label>
                <input
                  id="up-batch"
                  type="number"
                  min={2015}
                  max={2035}
                  className="input-control"
                  required
                  value={uploadForm.academicBatch}
                  onChange={(e) => setUploadForm({ ...uploadForm, academicBatch: e.target.value })}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="up-desc">Description</label>
              <textarea
                id="up-desc"
                className="textarea-control"
                placeholder="Topics covered, unit numbers, lecturer/textbook reference, exam usefulness..."
                value={uploadForm.description}
                onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="up-file">Document File (PDF, DOC, DOCX, PPT, PPTX, Images, ZIP — max 25 MB)</label>
              <input
                ref={fileInputRef}
                id="up-file"
                type="file"
                accept={ACCEPTED_FILES}
                className="input-control"
                required
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              />
            </div>

            <div style={{ display: 'grid', gap: '0.65rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                <input
                  type="checkbox"
                  checked={uploadForm.publiclyShared}
                  onChange={(e) => setUploadForm({ ...uploadForm, publiclyShared: e.target.checked })}
                />
                <span>Allow students from other departments (with cross-department browsing enabled) to view this resource</span>
              </label>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  required
                  checked={uploadForm.authorizationConfirmed}
                  onChange={(e) => setUploadForm({ ...uploadForm, authorizationConfirmed: e.target.checked })}
                />
                <span>I confirm I am authorized to share this academic or lecturer-provided material on Campus ReLoop.</span>
              </label>
            </div>

            <button type="submit" className="btn btn-cyan" disabled={uploading}>
              <Upload size={16} aria-hidden="true" />
              <span>{uploading ? 'Uploading Document...' : 'Upload Resource to Library'}</span>
            </button>
          </form>
        )
      )}

      {/* PDF / Image Preview Modal */}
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
              <span className="badge badge-emerald" style={{ marginBlockEnd: '0.35rem' }}>PDF &amp; Document Viewer</span>
              <h2 style={{ fontSize: '1.15rem', color: '#FFFFFF' }}>{previewState?.title || 'Document Preview'}</h2>
              <div className="mono" style={{ fontSize: '0.78rem', color: '#BFDBFE' }}>
                {previewState?.fileName}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
              <button
                type="button"
                className="btn btn-ghost"
                aria-label="Print previewed document"
                onClick={handlePrintPreview}
              >
                <Printer size={16} aria-hidden="true" />
                <span>Print</span>
              </button>
              <button
                type="button"
                className="btn btn-primary"
                aria-label="Close preview"
                onClick={closePreview}
              >
                <X size={18} aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>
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
          </div>
        </div>
      </dialog>

      {/* Report Inaccurate / Inappropriate Resource Modal */}
      <dialog ref={reportDialogRef} className="cr-dialog">
        <form className="dialog-body" onSubmit={handleSubmitReport}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.15rem' }}>Report Resource</h2>
            <button
              type="button"
              className="btn btn-ghost"
              aria-label="Close report modal"
              onClick={() => reportDialogRef.current?.close()}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Reporting: <strong>{reportTarget?.title}</strong>
          </p>

          <div className="field">
            <label htmlFor="rep-reason">Reason</label>
            <select
              id="rep-reason"
              className="select-control"
              value={reportForm.reason}
              onChange={(e) => setReportForm({ ...reportForm, reason: e.target.value })}
            >
              <option value="Incorrect or outdated syllabus">Incorrect or outdated syllabus</option>
              <option value="Wrong department or semester">Wrong department or semester</option>
              <option value="Corrupted or unreadable file">Corrupted or unreadable file</option>
              <option value="Unauthorized copyrighted material">Unauthorized copyrighted material</option>
              <option value="Irrelevant or spam upload">Irrelevant or spam upload</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="rep-details">Details (optional)</label>
            <textarea
              id="rep-details"
              className="textarea-control"
              maxLength={500}
              placeholder="Explain what needs correction or review..."
              value={reportForm.details}
              onChange={(e) => setReportForm({ ...reportForm, details: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
            <button type="button" className="btn btn-ghost" onClick={() => reportDialogRef.current?.close()}>Cancel</button>
            <button type="submit" className="btn btn-danger" disabled={submittingReport}>
              {submittingReport ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
