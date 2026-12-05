import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Repeat, X } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ExchangeZonePage() {
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const preselectedItemId = searchParams.get('requestedItemId') || '';

  const [overview, setOverview] = useState({ availableItems: [], requests: [] });
  const [myAvailableItems, setMyAvailableItems] = useState([]);
  const [form, setForm] = useState({ requestedItemId: preselectedItemId, offeredItemId: '', message: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadExchanges = async () => {
    setLoading(true);
    setError('');
    try {
      const [exData, myData] = await Promise.all([
        api.getExchanges(),
        user ? api.getMyListings() : Promise.resolve([])
      ]);
      setOverview(exData);
      const myAvail = myData.filter((i) => i.availabilityStatus === 'AVAILABLE');
      setMyAvailableItems(myAvail);

      const othersAvail = exData.availableItems.filter((i) => !user || i.seller?.id !== user.id);
      const hasPreselect = preselectedItemId && othersAvail.some((i) => String(i.id) === String(preselectedItemId));
      setForm((prev) => ({
        ...prev,
        requestedItemId: hasPreselect
          ? String(preselectedItemId)
          : (prev.requestedItemId || (othersAvail[0]?.id ? String(othersAvail[0].id) : '')),
        offeredItemId: prev.offeredItemId || (myAvail[0]?.id ? String(myAvail[0].id) : '')
      }));
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'Exchange Zone | Campus ReLoop';
    loadExchanges();
  }, [user]);

  const handlePropose = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.proposeExchange({
        requestedItemId: Number(form.requestedItemId),
        offeredItemId: Number(form.offeredItemId),
        message: form.message
      });
      showToast('Exchange proposal sent!', 'success');
      setForm((p) => ({ ...p, message: '' }));
      await loadExchanges();
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecision = async (id, action) => {
    try {
      if (action === 'accept') {
        await api.acceptExchange(id);
        showToast('Exchange accepted! +20 Exchange Credits awarded to both students.', 'success');
        await refreshProfile();
      } else {
        await api.rejectExchange(id);
        showToast('Exchange request rejected.', 'info');
      }
      await loadExchanges();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const otherItems = overview.availableItems.filter((i) => !user || i.seller?.id !== user.id);
  const pendingRequests = overview.requests.filter((r) => r.status === 'PENDING');
  const historyRequests = overview.requests.filter((r) => r.status !== 'PENDING');

  return (
    <div style={{ display: 'grid', gap: '2rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <span className="badge badge-emerald" style={{ marginBlockEnd: '0.45rem' }}>
            Earn +20 Exchange Credits per Swap
          </span>
          <h1 className="page-title">Academic Resource Exchange Zone</h1>
          <p className="page-subtitle">
            Trade your completed semester textbooks or laboratory kits directly with fellow students.
          </p>
        </div>
      </div>

      {/* Propose Exchange Form */}
      <section className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gap: '1rem' }}>
        {error && (
          <div role="alert" className="alert-error">
            <span>Failed to load exchanges: {error}</span>
            <button type="button" className="btn btn-ghost" style={{ minBlockSize: 36 }} onClick={loadExchanges}>
              Retry
            </button>
          </div>
        )}
        <h2 style={{ fontSize: '1.25rem' }}>Propose a Resource Swap</h2>
        {!user ? (
          <p style={{ color: 'var(--text-secondary)' }}>
            <Link to="/auth">Sign in</Link> and list at least one available resource to propose an exchange.
          </p>
        ) : myAvailableItems.length === 0 ? (
          <p style={{ color: 'var(--text-secondary)' }}>
            You need at least one AVAILABLE listing to offer in an exchange. <Link to="/add-resource">Add a resource</Link> first.
          </p>
        ) : (
          <form onSubmit={handlePropose} className="form-grid">
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="ex-offer">Resource You Offer</label>
                <select
                  id="ex-offer"
                  className="select-control"
                  required
                  value={form.offeredItemId}
                  onChange={(e) => setForm({ ...form, offeredItemId: e.target.value })}
                >
                  {myAvailableItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} (₹{item.expectedPrice})
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="ex-want">Resource You Request</label>
                <select
                  id="ex-want"
                  className="select-control"
                  required
                  value={form.requestedItemId}
                  onChange={(e) => setForm({ ...form, requestedItemId: e.target.value })}
                >
                  {otherItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} — {item.seller?.name} (₹{item.expectedPrice})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="ex-msg">Message to Owner</label>
              <input
                id="ex-msg"
                type="text"
                className="input-control"
                placeholder="e.g. Available near CSE Block after 3 PM for swap"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-cyan" disabled={submitting} style={{ justifySelf: 'start' }}>
              <Repeat size={16} aria-hidden="true" />
              <span>{submitting ? 'Sending Proposal...' : 'Send Exchange Request'}</span>
            </button>
          </form>
        )}
      </section>

      {/* Pending Exchange Requests */}
      <section style={{ display: 'grid', gap: '1rem' }}>
        <h2 style={{ fontSize: '1.35rem' }}>Active Exchange Requests ({pendingRequests.length})</h2>
        {loading ? (
          <div className="glass-card" style={{ padding: '1.5rem' }}>Loading exchanges...</div>
        ) : pendingRequests.length === 0 ? (
          <div className="glass-card" style={{ padding: '1.5rem', color: 'var(--text-secondary)' }}>
            No pending exchange proposals right now.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '0.9rem' }}>
            {pendingRequests.map((req) => {
              const isOwner = user && req.ownerId === user.id;
              return (
                <article key={req.id} className="glass-card" style={{ padding: '1.25rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ display: 'grid', gap: '0.3rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className="badge badge-amber">{req.status}</span>
                      <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        {req.requesterName} ({req.requesterUsn}) → {req.ownerName}
                      </span>
                    </div>
                    <p style={{ fontSize: '1rem', fontWeight: 600 }}>
                      Offers <span style={{ color: 'var(--accent-emerald)' }}>{req.offeredItemName}</span> for{' '}
                      <span style={{ color: 'var(--accent-primary)' }}>{req.requestedItemName}</span>
                    </p>
                    {req.message && <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>"{req.message}"</p>}
                  </div>

                  {isOwner ? (
                    <div style={{ display: 'flex', gap: '0.6rem' }}>
                      <button type="button" className="btn btn-cyan" onClick={() => handleDecision(req.id, 'accept')}>
                        <Check size={16} aria-hidden="true" />
                        <span>Accept (+20 Cr)</span>
                      </button>
                      <button type="button" className="btn btn-danger" onClick={() => handleDecision(req.id, 'reject')}>
                        <X size={16} aria-hidden="true" />
                        <span>Reject</span>
                      </button>
                    </div>
                  ) : user && req.requesterId === user.id ? (
                    <button type="button" className="btn btn-ghost" onClick={() => handleDecision(req.id, 'reject')}>
                      <X size={15} aria-hidden="true" />
                      <span>Withdraw Request</span>
                    </button>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Exchange History */}
      <section style={{ display: 'grid', gap: '0.85rem' }}>
        <h2 style={{ fontSize: '1.35rem' }}>Exchange History ({historyRequests.length})</h2>
        {historyRequests.length === 0 ? (
          <div className="glass-card" style={{ padding: '1.25rem', color: 'var(--text-muted)' }}>
            Completed and rejected exchanges will appear here.
          </div>
        ) : (
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Exchange history">
            <table className="cr-table">
              <thead>
                <tr>
                  <th scope="col">Offered Resource</th>
                  <th scope="col">Requested Resource</th>
                  <th scope="col">Participants</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {historyRequests.map((req) => (
                  <tr key={req.id}>
                    <td>{req.offeredItemName}</td>
                    <td>{req.requestedItemName}</td>
                    <td>{req.requesterName} ↔ {req.ownerName}</td>
                    <td>
                      <span className={`badge ${req.status === 'ACCEPTED' ? 'badge-emerald' : 'badge-slate'}`}>
                        {req.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
