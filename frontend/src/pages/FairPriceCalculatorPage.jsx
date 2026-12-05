import React, { useEffect, useState } from 'react';
import { Calculator, Cpu, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function FairPriceCalculatorPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    itemType: 'TEXTBOOK',
    itemName: 'Java OOP Textbook',
    originalPrice: 800,
    semestersUsed: 2,
    condition: 'GOOD',
    subject: 'Object Oriented Programming'
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runJavaCalculation = async (payload) => {
    setLoading(true);
    try {
      const data = await api.calculatePricing({
        ...payload,
        originalPrice: Number(payload.originalPrice),
        semestersUsed: Number(payload.semestersUsed)
      });
      setResult(data);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Fair Price Calculator | Campus ReLoop';
    runJavaCalculation(form);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    runJavaCalculation(form);
  };

  return (
    <div style={{ display: 'grid', gap: '2rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <span className="badge badge-emerald" style={{ marginBlockEnd: '0.45rem' }}>
            Java Recursive Method + Dynamic Method Dispatch
          </span>
          <h1 className="page-title">Fair Resale Price Calculator</h1>
          <p className="page-subtitle">
            Every calculation executes inside Java (<code className="mono">FairPriceCalculator.calculateDepreciation()</code> & <code className="mono">StudyItem.calculateResaleValue()</code>) via REST API.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(295px, 100%), 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        <form className="glass-panel form-grid" style={{ padding: '1.5rem' }} onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="calc-name">Resource Name</label>
            <input
              id="calc-name"
              type="text"
              className="input-control"
              required
              value={form.itemName}
              onChange={(e) => setForm({ ...form, itemName: e.target.value })}
            />
          </div>

          <div className="field">
            <label htmlFor="calc-type">Resource Hierarchy Class</label>
            <select
              id="calc-type"
              className="select-control"
              value={form.itemType}
              onChange={(e) => setForm({ ...form, itemType: e.target.value })}
            >
              <option value="TEXTBOOK">Textbook (14% recursive semester depreciation)</option>
              <option value="REFERENCE_BOOK">ReferenceTextbook (9% + demand retention)</option>
              <option value="LAB_KIT">LabKit (12% recursive depreciation)</option>
              <option value="STATIONERY">StationeryItem (15% recursive depreciation)</option>
            </select>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="calc-price">Original Price (₹)</label>
              <input
                id="calc-price"
                type="number"
                min="1"
                step="1"
                className="input-control"
                required
                value={form.originalPrice}
                onChange={(e) => setForm({ ...form, originalPrice: Number(e.target.value) })}
              />
            </div>

            <div className="field">
              <label htmlFor="calc-sems">Semesters Used</label>
              <input
                id="calc-sems"
                type="number"
                min="0"
                max="12"
                className="input-control"
                required
                value={form.semestersUsed}
                onChange={(e) => setForm({ ...form, semestersUsed: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="calc-cond">Item Condition (ItemCondition Enum)</label>
            <select
              id="calc-cond"
              className="select-control"
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
            >
              <option value="LIKE_NEW">LIKE_NEW</option>
              <option value="GOOD">GOOD</option>
              <option value="ANNOTATED">ANNOTATED</option>
              <option value="EXAM_READY">EXAM_READY</option>
            </select>
          </div>

          <button type="submit" className="btn btn-cyan" disabled={loading}>
            <Calculator size={16} aria-hidden="true" />
            <span>{loading ? 'Calculating in Java...' : 'Calculate Fair Resale Price'}</span>
          </button>
        </form>

        {result && (
          <div style={{ display: 'grid', gap: '1.25rem' }}>
            <div className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span className="badge badge-cyan">
                  <Cpu size={13} aria-hidden="true" /> Dispatched Class: {result.dispatchedClassName}
                </span>
                <span className="badge badge-navy">
                  Rate: {(result.depreciationRatePerSemester * 100).toFixed(0)}% / sem
                </span>
              </div>

              <div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Suggested Fair Resale Price</div>
                <div style={{ fontSize: '2.6rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                  ₹{Number(result.suggestedResalePrice).toFixed(2)}
                </div>
              </div>

              <div className="kpi-grid">
                <div className="glass-card" style={{ padding: '0.85rem' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Original Price</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>₹{Number(result.originalPrice).toFixed(2)}</div>
                </div>
                <div className="glass-card" style={{ padding: '0.85rem' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Age &amp; Condition</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700 }}>
                    {result.semestersUsed} sem (~{Number(result.semestersUsed) * 6} mo) • {result.condition}
                  </div>
                </div>
                <div className="glass-card" style={{ padding: '0.85rem' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Semester-Wise Depreciation</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent-amber)' }}>-₹{Number(result.depreciationAmount).toFixed(2)}</div>
                </div>
                <div className="glass-card" style={{ padding: '0.85rem' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Condition Adjustment</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent-amber)' }}>
                    {result.conditionAdjustment >= 0 ? '+' : ''}₹{Number(result.conditionAdjustment).toFixed(2)}
                  </div>
                </div>
                <div className="glass-card" style={{ padding: '0.85rem' }}>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Minimum Acceptable Price (60%)</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>₹{Number(result.minimumNegotiableFloor).toFixed(2)}</div>
                </div>
              </div>

              {/* How Suggested Price Was Calculated */}
              <div className="glass-card" style={{ padding: '1rem', display: 'grid', gap: '0.45rem', background: 'var(--surface-muted)' }}>
                <strong style={{ fontSize: '0.92rem', color: 'var(--accent-primary)' }}>
                  How Suggested Resale Value Was Calculated
                </strong>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  1. Starting from <strong>₹{Number(result.originalPrice).toFixed(2)}</strong>, Java recursively applies{' '}
                  <strong>{(result.depreciationRatePerSemester * 100).toFixed(0)}% depreciation per semester</strong> for{' '}
                  <strong>{result.semestersUsed} semester(s)</strong> (<em>{result.semestersUsed * 6} months</em> age) via{' '}
                  <code className="mono">FairPriceCalculator.calculateDepreciation()</code> → base value{' '}
                  <strong>₹{Number(result.depreciatedBaseValue).toFixed(2)}</strong>.
                </p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  2. Applying your item&apos;s <code className="mono">{result.condition}</code> condition factor via{' '}
                  <code className="mono">{result.dispatchedClassName}.calculateResaleValue()</code> produces{' '}
                  <strong>₹{Number(result.suggestedResalePrice).toFixed(2)}</strong>, with a 60% negotiable buyer floor of{' '}
                  <strong>₹{Number(result.minimumNegotiableFloor).toFixed(2)}</strong>.
                </p>
              </div>

              {/* Dynamic Method Dispatch Comparison */}
              <div className="glass-card" style={{ padding: '1rem', display: 'grid', gap: '0.45rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.86rem', color: 'var(--accent-cyan)', fontWeight: 600 }}>
                  <Sparkles size={15} aria-hidden="true" />
                  <span>Dynamic Method Dispatch Comparison (StudyItem Reference)</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                  <span><code>StudyItem = new Textbook(...)</code></span>
                  <strong>₹{Number(result.textbookComparisonPrice).toFixed(2)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                  <span><code>StudyItem = new ReferenceTextbook(...)</code></span>
                  <strong style={{ color: 'var(--accent-cyan)' }}>₹{Number(result.referenceBookComparisonPrice).toFixed(2)}</strong>
                </div>
              </div>
            </div>

            {/* Recursive Depreciation Steps */}
            <div className="table-wrapper" tabIndex={0} role="region" aria-label="Semester-wise recursive depreciation breakdown">
              <table className="cr-table">
                <thead>
                  <tr>
                    <th scope="col">Semester</th>
                    <th scope="col">Recursive Value Remaining</th>
                  </tr>
                </thead>
                <tbody>
                  {result.semesterTimeline?.map((step) => (
                    <tr key={step.semester}>
                      <td>Semester {step.semester}</td>
                      <td className="mono">₹{Number(step.valueAfterDepreciation).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
