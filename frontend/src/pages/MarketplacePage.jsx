import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Box, Grid3X3, Layers, RotateCcw, Search, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ResourceCard from '../components/ResourceCard';
import { ScrollReveal } from '../components/Card3D';

export default function MarketplacePage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [shelfMatrix, setShelfMatrix] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'matrix'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const buildFiltersFromParams = (params) => ({
    search: params.get('search') || '',
    department: params.get('department') || 'ALL',
    category: params.get('category') || 'ALL',
    itemType: params.get('itemType') || 'ALL',
    subject: params.get('subject') || '',
    semester: params.get('semester') || '',
    admissionBatch: params.get('admissionBatch') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    condition: params.get('condition') || 'ALL',
    rescueOnly: params.get('rescueOnly') === 'true',
    donationOnly: params.get('donationOnly') === 'true',
    ownDepartmentOnly: params.get('includeCrossDepartment') === 'false',
    sort: params.get('sort') || 'newest'
  });

  const [filters, setFilters] = useState(() => buildFiltersFromParams(searchParams));

  const fetchCatalog = async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const [listData, matrixData] = await Promise.all([
        api.listItems({
          ...activeFilters,
          ownDepartmentOnly: undefined,
          includeCrossDepartment: activeFilters.ownDepartmentOnly ? 'false' : undefined,
          rescueOnly: activeFilters.rescueOnly ? 'true' : undefined,
          donationOnly: activeFilters.donationOnly ? 'true' : undefined
        }),
        api.getShelfMatrix()
      ]);
      setItems(listData);
      setShelfMatrix(matrixData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Marketplace | Campus ReLoop';
    const nextFilters = buildFiltersFromParams(searchParams);
    setFilters(nextFilters);
    fetchCatalog(nextFilters);
  }, [searchParams, user?.id, user?.allowCrossDepartmentFeed]);

  const handleApplyFilters = (e) => {
    e?.preventDefault();
    const nextParams = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (k === 'ownDepartmentOnly') {
        if (v) nextParams.includeCrossDepartment = 'false';
      } else if (v && v !== 'ALL') {
        nextParams[k] = String(v);
      }
    });
    setSearchParams(nextParams);
    fetchCatalog(filters);
  };

  const handleReset = () => {
    const clean = {
      search: '',
      department: 'ALL',
      category: 'ALL',
      itemType: 'ALL',
      subject: '',
      semester: '',
      admissionBatch: '',
      minPrice: '',
      maxPrice: '',
      condition: 'ALL',
      rescueOnly: false,
      donationOnly: false,
      ownDepartmentOnly: false,
      sort: 'newest'
    };
    setFilters(clean);
    setSearchParams({});
    fetchCatalog(clean);
  };

  return (
    <div style={{ display: 'grid', gap: '1.75rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <h1 className="page-title">Academic Resource Marketplace</h1>
          <p className="page-subtitle">
            Browse verified textbooks, reference manuals, lab kits, and engineering gear directly from the Java backend.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <button
            type="button"
            className={`btn ${viewMode === 'grid' ? 'btn-cyan' : 'btn-ghost'}`}
            onClick={() => setViewMode('grid')}
          >
            <Grid3X3 size={16} aria-hidden="true" />
            <span>Cards Grid</span>
          </button>
          <button
            type="button"
            className={`btn ${viewMode === 'matrix' ? 'btn-cyan' : 'btn-ghost'}`}
            onClick={() => setViewMode('matrix')}
          >
            <Layers size={16} aria-hidden="true" />
            <span>2D Shelf Matrix</span>
          </button>
          <Link to="/" className="btn btn-ghost">
            <Box size={16} aria-hidden="true" />
            <span>3D Zones Hub</span>
          </Link>
        </div>
      </div>

      {/* Department Connection Scope Bar */}
      {user && (
        <div
          className="glass-card mint-highlight"
          style={{
            padding: '0.85rem 1.1rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem'
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem' }}>
            <ShieldCheck size={16} aria-hidden="true" />
            <span>
              <strong>Department Feed:</strong>{' '}
              {user.allowCrossDepartmentFeed && !filters.ownDepartmentOnly
                ? `${user.department} + Publicly Shared Cross-Department Items`
                : `${user.departmentName || user.department} (${user.department}) Only`}
            </span>
          </div>
          <Link to="/settings" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
            Change cross-department visibility in Settings
          </Link>
        </div>
      )}

      {/* Filter & Search Bar */}
      <search>
        <form className="glass-panel" style={{ padding: '1.35rem', display: 'grid', gap: '1rem' }} onSubmit={handleApplyFilters}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem' }}>
            <div className="field">
              <label htmlFor="mp-search">Search Keyword</label>
              <input
                id="mp-search"
                type="search"
                className="input-control"
                placeholder="Book, kit, or department..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="mp-dept">Department</label>
              <select
                id="mp-dept"
                className="select-control"
                value={filters.department}
                onChange={(e) => setFilters({ ...filters, department: e.target.value })}
              >
                <option value="ALL">All Departments</option>
                <option value="AIDS">AI &amp; Data Science (AIDS)</option>
                <option value="CSE">Computer Science (CSE)</option>
                <option value="ISE">Information Science (ISE)</option>
                <option value="ECE">Electronics &amp; Comm. (ECE)</option>
                <option value="EEE">Electrical &amp; Electronics (EEE)</option>
                <option value="ME">Mechanical Engg. (ME)</option>
                <option value="CE">Civil Engineering (CE)</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="mp-category">Campus Zone</label>
              <select
                id="mp-category"
                className="select-control"
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              >
                <option value="ALL">All Zones</option>
                <option value="Digital Library">Digital Library</option>
                <option value="Laboratory Zone">Laboratory Zone</option>
                <option value="Engineering Store">Engineering Store</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="mp-itemtype">Item Category</label>
              <select
                id="mp-itemtype"
                className="select-control"
                value={filters.itemType}
                onChange={(e) => setFilters({ ...filters, itemType: e.target.value })}
              >
                <option value="ALL">All Types</option>
                <option value="TEXTBOOK">Used Textbooks</option>
                <option value="REFERENCE_BOOK">Reference Books</option>
                <option value="LAB_KIT">Lab Kits</option>
                <option value="STATIONERY">Calculators &amp; Equipment</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="mp-subject">Subject</label>
              <input
                id="mp-subject"
                type="text"
                className="input-control"
                placeholder="e.g. Java, Algorithms, Physics"
                value={filters.subject}
                onChange={(e) => setFilters({ ...filters, subject: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="mp-sem">Semester</label>
              <select
                id="mp-sem"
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
              <label htmlFor="mp-condition">Item Condition</label>
              <select
                id="mp-condition"
                className="select-control"
                value={filters.condition}
                onChange={(e) => setFilters({ ...filters, condition: e.target.value })}
              >
                <option value="ALL">All Conditions</option>
                <option value="LIKE_NEW">LIKE_NEW</option>
                <option value="GOOD">GOOD</option>
                <option value="ANNOTATED">ANNOTATED</option>
                <option value="EXAM_READY">EXAM_READY</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="mp-batch">Admission Batch</label>
              <input
                id="mp-batch"
                type="number"
                min="2015"
                max="2035"
                placeholder="e.g. 2025"
                className="input-control"
                value={filters.admissionBatch}
                onChange={(e) => setFilters({ ...filters, admissionBatch: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="mp-min-price">Min Price (₹)</label>
              <input
                id="mp-min-price"
                type="number"
                min="0"
                className="input-control"
                value={filters.minPrice}
                onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="mp-max-price">Max Price (₹)</label>
              <input
                id="mp-max-price"
                type="number"
                min="0"
                className="input-control"
                value={filters.maxPrice}
                onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="mp-sort">Sort Order</label>
              <select
                id="mp-sort"
                className="select-control"
                value={filters.sort}
                onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Lowest Price</option>
                <option value="price_desc">Highest Price</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.85rem' }}>
            <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                <input
                  type="checkbox"
                  checked={filters.rescueOnly}
                  onChange={(e) => setFilters({ ...filters, rescueOnly: e.target.checked })}
                />
                <span>Semester-End Rescue Only</span>
              </label>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                <input
                  type="checkbox"
                  checked={filters.donationOnly}
                  onChange={(e) => setFilters({ ...filters, donationOnly: e.target.checked })}
                />
                <span>Free Donations Only</span>
              </label>

              {user?.allowCrossDepartmentFeed && (
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', cursor: 'pointer', fontSize: '0.9rem' }}>
                  <input
                    type="checkbox"
                    checked={filters.ownDepartmentOnly}
                    onChange={(e) => setFilters({ ...filters, ownDepartmentOnly: e.target.checked })}
                  />
                  <span>Filter strictly to {user.department} only</span>
                </label>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.65rem' }}>
              <button type="button" className="btn btn-ghost" onClick={handleReset}>
                <RotateCcw size={15} aria-hidden="true" />
                <span>Reset</span>
              </button>
              <button type="submit" className="btn btn-cyan">
                <Search size={15} aria-hidden="true" />
                <span>Apply Filters</span>
              </button>
            </div>
          </div>
        </form>
      </search>

      {/* Search Feedback Count */}
      <div aria-live="polite" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          {loading
            ? 'Searching MySQL catalog...'
            : `Showing ${items.length} available academic resource${items.length === 1 ? '' : 's'}`}
        </p>
        {shelfMatrix && (
          <span className="badge badge-navy mono">
            Java Static Counter: {shelfMatrix.totalItemsListed} / {shelfMatrix.maxListings} MAX_LISTINGS
          </span>
        )}
      </div>

      {error && (
        <div role="alert" className="alert-error">
          <span>{error}</span>
        </div>
      )}

      {viewMode === 'matrix' && shelfMatrix ? (
        <section style={{ display: 'grid', gap: '1.25rem' }}>
          <div className="glass-card" style={{ padding: '1.25rem' }}>
            <h2 style={{ fontSize: '1.2rem', marginBlockEnd: '0.35rem' }}>
              Java 2D Array: <code className="mono" style={{ color: 'var(--accent-cyan)' }}>Listings[category][shelf]</code>
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              Live memory snapshot from <code className="mono">com.campusmart.marketplace.ShelfMatrix</code> synchronized with MySQL.
            </p>
          </div>

          {shelfMatrix.rows.map((row) => (
            <ScrollReveal key={row.categoryRow}>
              <div className="glass-panel" style={{ padding: '1.25rem', display: 'grid', gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '1.05rem', color: 'var(--accent-cyan)' }}>
                  Row {row.categoryRow}: {row.categoryLabel}
                </h3>
                <span className="badge">{row.occupiedSlots.length} / {row.totalShelves} shelves occupied</span>
              </div>

              {row.occupiedSlots.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>All 25 shelf slots in this row are currently empty (`null`).</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.75rem' }}>
                  {row.occupiedSlots.map((slot) => (
                    <Link
                      key={`${slot.row}-${slot.shelf}`}
                      to={`/items/${slot.itemId}`}
                      className="glass-card"
                      style={{ padding: '0.85rem', display: 'grid', gap: '0.3rem', color: 'var(--text-primary)' }}
                    >
                      <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)' }}>
                        Listings[{slot.row}][{slot.shelf}]
                      </span>
                      <strong style={{ fontSize: '0.94rem' }}>{slot.itemName}</strong>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {slot.condition} • Java Fair: ₹{Number(slot.resaleValue).toFixed(0)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            </ScrollReveal>
          ))}
        </section>
      ) : loading ? (
        <div className="glass-card" style={{ padding: '2.5rem', textAlign: 'center' }}>Loading resources...</div>
      ) : items.length === 0 ? (
        <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
          <h2 style={{ fontSize: '1.35rem' }}>No matching resources found</h2>
          <p style={{ color: 'var(--text-secondary)' }}>
            Try clearing one or more filters, or upload this textbook/lab kit if you have one!
          </p>
          <button type="button" className="btn btn-primary" onClick={handleReset}>Clear All Filters</button>
        </div>
      ) : (
        <div className="cards-grid">
          {items.map((item) => (
            <ResourceCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
