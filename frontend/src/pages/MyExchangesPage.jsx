import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Check, X } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function MyExchangesPage() {
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMyExchanges = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await api.getExchanges();
      const mine = (data.requests || []).filter(
        (r) => r.requesterId === user.id || r.ownerId === user.id
      );
      setRequests(mine);
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    document.title = 'My Exchanges | Campus ReLoop';
    loadMyExchanges();
  }, [user]);

  const handleAction = async (id, action) => {
    try {
      if (action === 'accept') {
        await api.acceptExchange(id);
        showToast('Exchange accepted! +20 Exchange Credits earned.', 'success');
        await refreshProfile();
      } else {
        await api.rejectExchange(id);
        showToast('Exchange request rejected.', 'info');
      }
      await loadMyExchanges();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (!user) {
    return (
      <div className="glass-panel" style={{ padding: '2.25rem', textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
        <h1 className="page-title">My Exchanges</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Sign in to track incoming and outgoing exchange requests.</p>
        <Link to="/auth" className="btn btn-primary">Student Login</Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <span className="badge badge-emerald" style={{ marginBlockEnd: '0.45rem' }}>
            <ArrowLeftRight size={13} aria-hidden="true" /> Peer Swaps
          </span>
          <h1 className="page-title">My Exchange Requests</h1>
          <p className="page-subtitle">Manage incoming swap offers and track your outgoing resource exchange proposals.</p>
        </div>
        <Link to="/exchange" className="btn btn-primary">Propose New Exchange</Link>
      </div>

      {error && (
        <div role="alert" className="alert-error">
          <span>Failed to load your exchanges: {error}</span>
          <button type="button" className="btn btn-ghost" style={{ minBlockSize: 36 }} onClick={loadMyExchanges}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>Loading your exchanges...</div>
      ) : requests.length === 0 ? (
        <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', display: 'grid', gap: '0.85rem', justifyItems: 'center' }}>
          <p style={{ color: 'var(--text-secondary)' }}>You have no exchange requests yet.</p>
          <Link to="/exchange" className="btn btn-ghost">Visit Exchange Zone</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '0.9rem' }}>
          {requests.map((req) => {
            const isIncoming = req.ownerId === user.id;
            return (
              <article key={req.id} className="glass-card" style={{ padding: '1.25rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                <div style={{ display: 'grid', gap: '0.3rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span className={`badge ${req.status === 'ACCEPTED' ? 'badge-emerald' : req.status === 'REJECTED' ? 'badge-slate' : 'badge-amber'}`}>
                      {req.status}
                    </span>
                    <span className="badge badge-navy">{isIncoming ? 'Incoming Offer' : 'Outgoing Offer'}</span>
                  </div>
                  <p style={{ fontWeight: 600 }}>
                    {req.offeredItemName} ↔ {req.requestedItemName}
                  </p>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    {req.requesterName} ({req.requesterUsn}) → {req.ownerName}
                  </p>
                </div>

                {isIncoming && req.status === 'PENDING' ? (
                  <div style={{ display: 'flex', gap: '0.55rem' }}>
                    <button type="button" className="btn btn-primary" onClick={() => handleAction(req.id, 'accept')}>
                      <Check size={15} aria-hidden="true" />
                      <span>Accept</span>
                    </button>
                    <button type="button" className="btn btn-danger" onClick={() => handleAction(req.id, 'reject')}>
                      <X size={15} aria-hidden="true" />
                      <span>Reject</span>
                    </button>
                  </div>
                ) : !isIncoming && req.status === 'PENDING' ? (
                  <button type="button" className="btn btn-ghost" onClick={() => handleAction(req.id, 'reject')}>
                    <X size={15} aria-hidden="true" />
                    <span>Withdraw Proposal</span>
                  </button>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
