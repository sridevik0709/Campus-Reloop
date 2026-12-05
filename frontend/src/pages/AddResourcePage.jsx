import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calculator, Code2, PackagePlus, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const IMAGE_PRESETS = [
  { label: 'Textbook Illustration', url: '/assets/textbook-card.svg' },
  { label: 'Reference Book Illustration', url: '/assets/reference-book-card.svg' },
  { label: 'Lab Kit / Arduino Illustration', url: '/assets/lab-kit-card.svg' },
  { label: 'Calculator / Engineering Gear', url: '/assets/stationery-card.svg' }
];

export default function AddResourcePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [quickPipeInput, setQuickPipeInput] = useState('JAVA|GOOD|250');
  const [pipePreview, setPipePreview] = useState(null);
  const [errorBanner, setErrorBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    api.getDepartments()
      .then((list) => setDepartments(list))
      .catch(() => setDepartments([]));
  }, []);

  const [form, setForm] = useState({
    name: '',
    itemType: 'TEXTBOOK',
    category: 'Digital Library',
    subject: '',
    department: user?.department || 'AIDS',
    semester: user?.semester || 3,
    admissionBatch: user?.admissionYear || 2025,
    publiclyShared: false,
    originalPrice: '',
    expectedPrice: '',
    semestersUsed: 1,
    condition: 'GOOD',
    description: '',
    imageUrl: '/assets/textbook-card.svg',
    donation: false,
    semesterRescue: false,
    biddingEnabled: true,
    negotiable: true,
    physicalCondition: 'Good - Clean Spine',
    missingPages: 0,
    handwrittenNotes: false,
    missingComponents: 'None',
    workingStatus: 'Fully Working'
  });

  useEffect(() => {
    document.title = 'Add Resource | Campus ReLoop';
  }, []);

  const handleItemTypeChange = (nextType) => {
    const categoryMap = {
      TEXTBOOK: 'Digital Library',
      REFERENCE_BOOK: 'Digital Library',
      LAB_KIT: 'Laboratory Zone',
      STATIONERY: 'Engineering Store'
    };
    const imageMap = {
      TEXTBOOK: '/assets/textbook-card.svg',
      REFERENCE_BOOK: '/assets/reference-book-card.svg',
      LAB_KIT: '/assets/lab-kit-card.svg',
      STATIONERY: '/assets/stationery-card.svg'
    };
    setForm((prev) => ({
      ...prev,
      itemType: nextType,
      category: categoryMap[nextType] || 'Digital Library',
      imageUrl: imageMap[nextType] || prev.imageUrl
    }));
  };

  const handleJavaPipeParse = async () => {
    setErrorBanner('');
    try {
      const parsed = await api.parsePipeLine(quickPipeInput);
      setPipePreview(parsed);
      setForm((prev) => ({
        ...prev,
        name: parsed.itemName,
        condition: parsed.condition,
        originalPrice: String(Math.round(parsed.price * 1.5)),
        expectedPrice: String(parsed.price),
        physicalCondition: parsed.condition
      }));
      showToast('Parsed in Java via String.split("|") and ItemCondition.valueOf()!', 'success');
    } catch (err) {
      setErrorBanner(err.message);
      showToast(err.message, 'error');
    }
  };

  const handleAutoSuggestPrice = async () => {
    if (!form.originalPrice || Number(form.originalPrice) <= 0) {
      showToast('Enter original price first so Java can calculate fair resale value.', 'error');
      return;
    }
    try {
      const breakdown = await api.calculatePricing({
        itemType: form.itemType,
        itemName: form.name || 'Academic Resource',
        originalPrice: Number(form.originalPrice),
        semestersUsed: Number(form.semestersUsed),
        condition: form.condition,
        subject: form.subject || 'Engineering'
      });
      setForm((prev) => ({ ...prev, expectedPrice: String(breakdown.suggestedResalePrice) }));
      showToast(`Java Fair Price computed: ₹${breakdown.suggestedResalePrice}`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorBanner('');
    setSubmitting(true);
    try {
      const created = await api.createItem({
        ...form,
        semester: Number(form.semester),
        admissionBatch: form.admissionBatch ? Number(form.admissionBatch) : undefined,
        publiclyShared: Boolean(form.publiclyShared),
        originalPrice: Number(form.originalPrice),
        expectedPrice: form.donation ? 0 : Number(form.expectedPrice || 0),
        semestersUsed: Number(form.semestersUsed),
        missingPages: Number(form.missingPages || 0)
      });
      showToast(
        form.donation
          ? `Donated "${created.name}"! You earned +25 Exchange Credits.`
          : `Listed "${created.name}" on Shelf [${created.shelfRow}][${created.shelfCol}]!`,
        'success'
      );
      navigate(`/items/${created.id}`);
    } catch (err) {
      setErrorBanner(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
        <h1 className="page-title">Upload Academic Resource</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Please sign in with your student USN account before listing or donating resources.</p>
        <Link to="/auth" className="btn btn-cyan">Sign In / Register</Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '880px', marginInline: 'auto', display: 'grid', gap: '1.75rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <h1 className="page-title">List or Donate a Resource</h1>
          <p className="page-subtitle">
            Upload used textbooks, reference manuals, lab kits, or engineering instruments with an Academic Condition Passport.
          </p>
        </div>
      </div>

      {/* Module 5 String.split("|") Quick Import */}
      <section className="glass-card" style={{ padding: '1.25rem', display: 'grid', gap: '0.85rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-cyan)', fontWeight: 600 }}>
          <Code2 size={18} aria-hidden="true" />
          <span>Quick Import via Java Pipe Parser (<code>NAME|CONDITION|PRICE</code>)</span>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <label htmlFor="pipe-input" className="visually-hidden">Pipe formatted item string</label>
          <input
            id="pipe-input"
            type="text"
            className="input-control mono"
            style={{ flex: '1 1 260px' }}
            value={quickPipeInput}
            onChange={(e) => setQuickPipeInput(e.target.value)}
            placeholder="JAVA|GOOD|250"
          />
          <button type="button" className="btn btn-primary" onClick={handleJavaPipeParse}>
            <Sparkles size={16} aria-hidden="true" />
            <span>Parse in Java</span>
          </button>
        </div>
        {pipePreview && (
          <pre className="mono" style={{ margin: 0, padding: '0.75rem', borderRadius: '10px', background: '#0B1F3A', fontSize: '0.82rem', color: '#A7F3D0' }}>
            {pipePreview.formattedDetails}
          </pre>
        )}
      </section>

      {errorBanner && (
        <div role="alert" className="alert-error">
          <span>{errorBanner}</span>
        </div>
      )}

      <form className="glass-panel form-grid" style={{ padding: '1.75rem' }} onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="res-name">Item Name</label>
            <input
              id="res-name"
              type="text"
              className="input-control"
              required
              placeholder="e.g. Core Java Vol 1 or Arduino Starter Kit"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <span className="error-msg">Enter the resource name.</span>
          </div>

          <div className="field">
            <label htmlFor="res-type">Resource Type (OOP Subclass)</label>
            <select
              id="res-type"
              className="select-control"
              value={form.itemType}
              onChange={(e) => handleItemTypeChange(e.target.value)}
            >
              <option value="TEXTBOOK">Textbook (Row 0)</option>
              <option value="REFERENCE_BOOK">Reference Textbook (Row 1)</option>
              <option value="LAB_KIT">Laboratory Kit (Row 2)</option>
              <option value="STATIONERY">Engineering Stationery / Calculator (Row 3)</option>
            </select>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="res-category">Marketplace Zone</label>
            <select
              id="res-category"
              className="select-control"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="Digital Library">Digital Library</option>
              <option value="Laboratory Zone">Laboratory Zone</option>
              <option value="Engineering Store">Engineering Store</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="res-subject">Subject</label>
            <input
              id="res-subject"
              type="text"
              className="input-control"
              required
              placeholder="e.g. Object Oriented Programming with Java"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
            <span className="error-msg">Subject is required.</span>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="res-dept">Department</label>
            <select
              id="res-dept"
              className="select-control"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            >
              {(departments.length > 0
                ? departments
                : [{ code: user?.department || 'AIDS', name: user?.departmentName || 'Artificial Intelligence and Data Science' }]
              ).map((d) => (
                <option key={d.code} value={d.code}>{d.name} ({d.code})</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="res-sem">Semester</label>
            <select
              id="res-sem"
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

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="res-orig-price">Original MRP Price (₹)</label>
            <input
              id="res-orig-price"
              type="number"
              min="1"
              step="1"
              className="input-control"
              required
              value={form.originalPrice}
              onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
            />
            <span className="error-msg">Enter a valid original price greater than 0.</span>
          </div>

          <div className="field">
            <label htmlFor="res-expected-price">Expected Selling Price (₹)</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id="res-expected-price"
                type="number"
                min="0"
                step="1"
                className="input-control"
                style={{ flex: 1 }}
                disabled={form.donation}
                required={!form.donation}
                value={form.donation ? '0' : form.expectedPrice}
                onChange={(e) => setForm({ ...form, expectedPrice: e.target.value })}
              />
              <button type="button" className="btn btn-ghost" disabled={form.donation} onClick={handleAutoSuggestPrice} title="Calculate Fair Resale Price via Java">
                <Calculator size={16} aria-hidden="true" />
                <span>Auto</span>
              </button>
            </div>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="res-condition">Item Condition (Java Enum)</label>
            <select
              id="res-condition"
              className="select-control"
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value, physicalCondition: e.target.value })}
            >
              <option value="LIKE_NEW">LIKE_NEW</option>
              <option value="GOOD">GOOD</option>
              <option value="ANNOTATED">ANNOTATED</option>
              <option value="EXAM_READY">EXAM_READY</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="res-sem-used">Semesters Used</label>
            <input
              id="res-sem-used"
              type="number"
              min="0"
              max="10"
              className="input-control"
              value={form.semestersUsed}
              onChange={(e) => setForm({ ...form, semestersUsed: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label htmlFor="res-img-preset">Image Artwork Preset</label>
            <select
              id="res-img-preset"
              className="select-control"
              value={IMAGE_PRESETS.some((p) => p.url === form.imageUrl) ? form.imageUrl : ''}
              onChange={(e) => e.target.value && setForm({ ...form, imageUrl: e.target.value })}
            >
              {IMAGE_PRESETS.map((p) => (
                <option key={p.url} value={p.url}>{p.label}</option>
              ))}
              <option value="">Custom Image URL</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="res-img-url">Image URL</label>
            <input
              id="res-img-url"
              type="text"
              className="input-control"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="res-desc">Description</label>
          <textarea
            id="res-desc"
            className="textarea-control"
            placeholder="Describe edition, included notes, sensors, or exam highlights..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        {/* Academic Condition Passport Fields */}
        <fieldset style={{ border: '1px solid var(--border-strong)', background: 'var(--surface-muted)', borderRadius: '12px', padding: '1rem' }}>
          <legend style={{ paddingInline: '0.5rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
            Academic Condition Passport (Item.ConditionReport)
          </legend>
          <div className="form-grid-2" style={{ marginBlockStart: '0.5rem' }}>
            <div className="field">
              <label htmlFor="cp-phys">Physical Condition Summary</label>
              <input
                id="cp-phys"
                type="text"
                className="input-control"
                value={form.physicalCondition}
                onChange={(e) => setForm({ ...form, physicalCondition: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="cp-pages">Missing Pages Count</label>
              <input
                id="cp-pages"
                type="number"
                min="0"
                className="input-control"
                value={form.missingPages}
                onChange={(e) => setForm({ ...form, missingPages: Number(e.target.value) })}
              />
            </div>

            <div className="field">
              <label htmlFor="cp-comp">Missing Components (if lab kit)</label>
              <input
                id="cp-comp"
                type="text"
                className="input-control"
                value={form.missingComponents}
                onChange={(e) => setForm({ ...form, missingComponents: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="cp-work">Working Status</label>
              <input
                id="cp-work"
                type="text"
                className="input-control"
                value={form.workingStatus}
                onChange={(e) => setForm({ ...form, workingStatus: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', marginBlockStart: '0.9rem' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.handwrittenNotes}
                onChange={(e) => setForm({ ...form, handwrittenNotes: e.target.checked })}
              />
              <span>Includes helpful handwritten notes</span>
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.donation}
                onChange={(e) => setForm({ ...form, donation: e.target.checked })}
              />
              <span style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>Donate for Free (+25 Exchange Credits!)</span>
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.semesterRescue}
                onChange={(e) => setForm({ ...form, semesterRescue: e.target.checked })}
              />
              <span>Mark as Semester-End Resource Rescue</span>
            </label>

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.publiclyShared}
                onChange={(e) => setForm({ ...form, publiclyShared: e.target.checked })}
              />
              <span>Allow students from other departments to discover (Public Cross-Dept Share)</span>
            </label>

            {!form.donation && (
              <>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.biddingEnabled}
                    onChange={(e) => setForm({ ...form, biddingEnabled: e.target.checked })}
                  />
                  <span>Enable Live Bidding</span>
                </label>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.negotiable}
                    onChange={(e) => setForm({ ...form, negotiable: e.target.checked })}
                  />
                  <span>Allow Negotiable Offers</span>
                </label>
              </>
            )}
          </div>
        </fieldset>

        <button type="submit" className="btn btn-cyan" disabled={submitting}>
          <PackagePlus size={17} aria-hidden="true" />
          <span>{submitting ? 'Publishing Resource...' : form.donation ? 'Publish Free Donation' : 'Publish Resource to Marketplace'}</span>
        </button>
      </form>
    </div>
  );
}
