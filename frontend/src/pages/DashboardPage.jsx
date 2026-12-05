import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, FolderTree, Gavel, PackageCheck, Search, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ResourceCard from '../components/ResourceCard';
import AnimatedStat from '../components/AnimatedStat';
import CampusHeroShowcase from '../components/CampusHeroShowcase';
import { TiltCard } from '../components/Card3D';

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [impact, setImpact] = useState(null);
  const [catalogItems, setCatalogItems] = useState([]);
  const [hierarchy, setHierarchy] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Hierarchy drill-down filters (College -> Department -> Admission Batch -> Semester -> Subject)
  const [treeFilter, setTreeFilter] = useState({
    admissionBatch: '',
    semester: '',
    subject: '',
    seniorsOnly: false
  });

  // Academic Resource Matching state
  const [matchParams, setMatchParams] = useState({
    department: user?.department || 'AIDS',
    semester: user?.semester || 3,
    subject: '',
    itemType: 'ALL'
  });
  const [matchedItems, setMatchedItems] = useState([]);
  const [matching, setMatching] = useState(false);

  const loadHierarchy = async (activeFilters = treeFilter) => {
    try {
      const data = await api.getDepartmentHierarchy({
        admissionBatch: activeFilters.admissionBatch || undefined,
        semester: activeFilters.semester || undefined,
        subject: activeFilters.subject || undefined,
        seniorsOnly: activeFilters.seniorsOnly ? 'true' : undefined
      });
      setHierarchy(data);
    } catch {
      setHierarchy(null);
    }
  };

  useEffect(() => {
    api.getDepartments()
      .then((list) => setDepartments(list))
      .catch(() => setDepartments([]));
  }, []);

  useEffect(() => {
    document.title = 'Dashboard / Home | Campus ReLoop';
    Promise.allSettled([api.listItems({ sort: 'newest' }), api.getImpact()])
      .then(([itemsRes, impactRes]) => {
        if (itemsRes.status === 'fulfilled') setCatalogItems(itemsRes.value || []);
        if (impactRes.status === 'fulfilled') setImpact(impactRes.value);
      });

    if (!user) {
      setLoading(false);
      return;
    }
    setMatchParams((prev) => ({
      ...prev,
      department: user.department || prev.department,
      semester: user.semester || prev.semester
    }));
    Promise.all([api.getDashboard(), loadHierarchy(treeFilter)])
      .then(([data]) => {
        setDashboard(data);
        setMatchedItems(data.recommendedResources || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  const handleMatchSearch = async (e) => {
    e.preventDefault();
    setMatching(true);
    try {
      const results = await api.matchResources({
        department: matchParams.department,
        semester: matchParams.semester,
        subject: matchParams.subject,
        itemType: matchParams.itemType === 'ALL' ? '' : matchParams.itemType
      });
      setMatchedItems(results);
    } finally {
      setMatching(false);
    }
  };

  const handleHierarchyFilter = (e) => {
    e.preventDefault();
    loadHierarchy(treeFilter);
  };

  return (
    <div style={{ display: 'grid', gap: '2.75rem' }}>
      <CampusHeroShowcase impact={impact} items={catalogItems} />

      {!user ? (
        <section className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <div style={{ display: 'grid', gap: '0.35rem' }}>
            <h2 style={{ fontSize: '1.3rem' }}>Connect Your SMVITM Student Workspace</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Sign in with your USN or college email to track department feeds, active bids, exchange credits, and semester-matched resources.
            </p>
          </div>
          <Link to="/auth" className="btn btn-primary">Student Login / Register</Link>
        </section>
      ) : (
        <>
          <section className="glass-card" style={{ padding: '1.25rem 1.45rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
            <div style={{ display: 'grid', gap: '0.35rem' }}>
              <span className="badge badge-cyan" style={{ width: 'fit-content' }}>
                {user.usn} • {user.departmentName || user.department} ({user.department}) •{' '}
                {user.admissionYear ? `${user.admissionYear} Batch • ` : ''}Semester {user.semester}
              </span>
              <h2 style={{ fontSize: '1.35rem' }}>Student Workspace — {user.name}</h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                {user.collegeName || 'Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal'} —{' '}
                {user.allowCrossDepartmentFeed
                  ? 'Cross-department public sharing enabled'
                  : `Connected strictly to ${user.department} feed`}
                {' • '}
                <Link to="/settings">Manage visibility</Link>
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <Link to="/add-resource" className="btn btn-cyan">Add New Resource</Link>
              <Link to="/my-listings" className="btn btn-ghost">Manage My Listings</Link>
            </div>
          </section>

      {error && (
        <div role="alert" className="alert-error">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>Loading dashboard metrics...</div>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <div className="kpi-grid">
            <TiltCard style={{ padding: '1.25rem', display: 'grid', gap: '0.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                <span>Listed Items</span>
                <BookOpen size={17} color="#0284C7" aria-hidden="true" />
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 700 }}><AnimatedStat value={dashboard?.listedItemsCount ?? 0} /></div>
            </TiltCard>

            <TiltCard style={{ padding: '1.25rem', display: 'grid', gap: '0.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                <span>Sold / Reused</span>
                <PackageCheck size={17} color="#047857" aria-hidden="true" />
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent-emerald)' }}><AnimatedStat value={dashboard?.soldItemsCount ?? 0} /></div>
            </TiltCard>

            <TiltCard style={{ padding: '1.25rem', display: 'grid', gap: '0.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                <span>Active Bids</span>
                <Gavel size={17} color="#0F4C81" aria-hidden="true" />
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent-primary)' }}><AnimatedStat value={dashboard?.activeBidsCount ?? 0} /></div>
            </TiltCard>

            <TiltCard style={{ padding: '1.25rem', display: 'grid', gap: '0.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                <span>Exchange Credits</span>
                <Award size={17} color="#B45309" aria-hidden="true" />
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent-amber)' }}><AnimatedStat value={dashboard?.exchangeCredits ?? 0} /></div>
            </TiltCard>
          </div>

          {/* Department-Wise Connection Hierarchy: College -> Department -> Admission Batch -> Semester -> Subject */}
          <section className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gap: '1.15rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h2 style={{ fontSize: '1.3rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FolderTree size={20} color="#047857" aria-hidden="true" />
                  <span>Department Academic Structure</span>
                </h2>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBlockStart: '0.2rem' }}>
                  {hierarchy?.scopeSummary || 'College → Department → Admission Batch → Semester → Subject'}
                </p>
              </div>
              <Link to="/academic-resources" className="btn btn-ghost" style={{ minBlockSize: 38, fontSize: '0.84rem' }}>
                Open Academic Resources
              </Link>
            </div>

            <form
              onSubmit={handleHierarchyFilter}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '0.75rem',
                alignItems: 'end'
              }}
            >
              <div className="field">
                <label htmlFor="tree-batch">Admission Batch</label>
                <input
                  id="tree-batch"
                  type="number"
                  min={2015}
                  max={2035}
                  placeholder="All Batches"
                  className="input-control"
                  value={treeFilter.admissionBatch}
                  onChange={(e) => setTreeFilter({ ...treeFilter, admissionBatch: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="tree-sem">Semester</label>
                <select
                  id="tree-sem"
                  className="select-control"
                  value={treeFilter.semester}
                  onChange={(e) => setTreeFilter({ ...treeFilter, semester: e.target.value })}
                >
                  <option value="">All Semesters</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>Semester {s}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="tree-subj">Subject</label>
                <input
                  id="tree-subj"
                  type="text"
                  placeholder="Filter by subject..."
                  className="input-control"
                  value={treeFilter.subject}
                  onChange={(e) => setTreeFilter({ ...treeFilter, subject: e.target.value })}
                />
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', minBlockSize: 44, fontSize: '0.86rem' }}>
                <input
                  type="checkbox"
                  checked={treeFilter.seniorsOnly}
                  onChange={(e) => setTreeFilter({ ...treeFilter, seniorsOnly: e.target.checked })}
                />
                <span>Senior batches only</span>
              </label>

              <button type="submit" className="btn btn-primary">Filter Structure</button>
            </form>

            {(!hierarchy?.departments || hierarchy.departments.length === 0) ? (
              <p style={{ color: 'var(--text-muted)' }}>No department nodes available for the selected filters.</p>
            ) : (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {hierarchy.departments.map((deptNode) => (
                  <div
                    key={deptNode.code}
                    className="glass-card"
                    style={{ padding: '1rem', display: 'grid', gap: '0.85rem' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '1.02rem', color: 'var(--accent-primary)' }}>
                        {deptNode.name} ({deptNode.code})
                      </strong>
                      <span className="badge badge-emerald">{deptNode.totalResources} resources</span>
                    </div>

                    {deptNode.batches.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                        No resources have been uploaded matching these batch/semester filters yet.
                      </p>
                    ) : (
                      <div style={{ display: 'grid', gap: '0.75rem' }}>
                        {deptNode.batches.map((batch) => (
                          <div
                            key={batch.admissionBatch}
                            style={{
                              padding: '0.75rem',
                              borderRadius: 'var(--radius-sm)',
                              background: 'var(--surface-muted)',
                              border: '1px solid var(--border-subtle)',
                              display: 'grid',
                              gap: '0.55rem'
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                              <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                                {batch.label} {batch.seniorBatch ? '• Senior Batch' : ''}
                              </span>
                              <span className="badge badge-cyan">{batch.resourceCount} items</span>
                            </div>

                            {batch.semesters.map((sem) => (
                              <div key={sem.semester} style={{ paddingInlineStart: '0.6rem', display: 'grid', gap: '0.35rem' }}>
                                <div style={{ fontSize: '0.84rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                                  Semester {sem.semester}
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                  {sem.subjects.map((subj) => (
                                    <Link
                                      key={subj.subject}
                                      to={`/marketplace?department=${encodeURIComponent(deptNode.code)}&semester=${sem.semester}&subject=${encodeURIComponent(subj.subject)}`}
                                      className="badge"
                                      style={{ textDecoration: 'none' }}
                                    >
                                      {subj.subject} ({subj.resourceCount})
                                    </Link>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Department-Connected Academic Resource Matching */}
          <section className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gap: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <Sparkles size={20} color="#0284C7" aria-hidden="true" />
              <div>
                <h2 style={{ fontSize: '1.35rem' }}>Academic Resource Matching</h2>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  Strictly scoped to {user.department} by default; unrelated departments appear only if publicly shared and opted in via Settings.
                </p>
              </div>
            </div>

            <form
              onSubmit={handleMatchSearch}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: '0.85rem',
                alignItems: 'end'
              }}
            >
              <div className="field">
                <label htmlFor="match-dept">Department</label>
                <select
                  id="match-dept"
                  className="select-control"
                  value={matchParams.department}
                  onChange={(e) => setMatchParams({ ...matchParams, department: e.target.value })}
                >
                  {(departments.length > 0
                    ? departments
                    : [{ code: user?.department || 'AIDS', name: user?.departmentName || 'Artificial Intelligence and Data Science' }]
                  )
                    .filter((d) => user.allowCrossDepartmentFeed || user.role === 'ADMIN' || d.code === user.department)
                    .map((d) => (
                      <option key={d.code} value={d.code}>{d.name} ({d.code})</option>
                    ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="match-sem">Semester</label>
                <select
                  id="match-sem"
                  className="select-control"
                  value={matchParams.semester}
                  onChange={(e) => setMatchParams({ ...matchParams, semester: Number(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>Semester {s}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="match-subj">Subject Keyword</label>
                <input
                  id="match-subj"
                  type="text"
                  className="input-control"
                  placeholder="e.g. Java, DAA, IoT"
                  value={matchParams.subject}
                  onChange={(e) => setMatchParams({ ...matchParams, subject: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="match-type">Resource Type</label>
                <select
                  id="match-type"
                  className="select-control"
                  value={matchParams.itemType}
                  onChange={(e) => setMatchParams({ ...matchParams, itemType: e.target.value })}
                >
                  <option value="ALL">All Types</option>
                  <option value="TEXTBOOK">Textbook</option>
                  <option value="REFERENCE_BOOK">Reference Book</option>
                  <option value="LAB_KIT">Laboratory Kit</option>
                  <option value="STATIONERY">Stationery</option>
                </select>
              </div>

              <button type="submit" className="btn btn-cyan" disabled={matching}>
                <Search size={16} aria-hidden="true" />
                <span>{matching ? 'Matching...' : 'Find Matches'}</span>
              </button>
            </form>

            {matchedItems.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No matching resources found for your department &amp; filters yet.</p>
            ) : (
              <div className="cards-grid">
                {matchedItems.map((item) => (
                  <ResourceCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </section>

          {/* Recent Transactions */}
          <section style={{ display: 'grid', gap: '0.85rem' }}>
            <h2 style={{ fontSize: '1.35rem' }}>Recent Transactions</h2>
            {(!dashboard?.recentTransactions || dashboard.recentTransactions.length === 0) ? (
              <div className="glass-card" style={{ padding: '1.5rem', color: 'var(--text-secondary)' }}>
                No transactions yet. Buy, donate, or exchange a resource to start tracking savings!
              </div>
            ) : (
              <div className="table-wrapper" tabIndex={0} role="region" aria-label="Recent student transactions">
                <table className="cr-table">
                  <thead>
                    <tr>
                      <th scope="col">Resource</th>
                      <th scope="col">Type</th>
                      <th scope="col">Buyer</th>
                      <th scope="col">Seller</th>
                      <th scope="col">Final Price</th>
                      <th scope="col">Savings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.recentTransactions.map((tx) => (
                      <tr key={tx.id}>
                        <td><Link to={`/items/${tx.itemId}`}>{tx.itemName}</Link></td>
                        <td><span className="badge badge-navy">{tx.transactionType}</span></td>
                        <td>{tx.buyerName}</td>
                        <td>{tx.sellerName}</td>
                        <td>₹{Number(tx.finalPrice).toFixed(2)}</td>
                        <td style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>₹{Number(tx.savings).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
        </>
      )}
    </div>
  );
}
