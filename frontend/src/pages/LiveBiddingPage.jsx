import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Cpu, Gavel, Play } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

function formatCountdown(endsAt) {
  if (!endsAt) return '72h remaining';
  const diff = new Date(endsAt).getTime() - Date.now();
  if (diff <= 0) return 'Closing soon';
  const hrs = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const secs = Math.floor((diff % (1000 * 60)) / 1000);
  return `${hrs}h ${mins}m ${secs}s`;
}

export default function LiveBiddingPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [auctions, setAuctions] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [bidSummary, setBidSummary] = useState(null);
  const [bidAmount, setBidAmount] = useState('');
  const [bidError, setBidError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [, setTick] = useState(0);

  // Multithreading simulator state
  const [simForm, setSimForm] = useState({
    bookTitle: 'JAVA PROGRAMMING',
    startingBid: 250,
    buyer1Name: 'StudentBuyerThread1 (Padmini)',
    buyer1Bid: 320,
    buyer2Name: 'StudentBuyerThread2 (Shripoorna)',
    buyer2Bid: 375
  });
  const [simResult, setSimResult] = useState(null);
  const [simRunning, setSimRunning] = useState(false);

  const loadAuctions = async () => {
    try {
      const list = await api.getActiveAuctions();
      setAuctions(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const loadSelectedBids = async (itemId) => {
    if (!itemId) return;
    try {
      const data = await api.getBidsForItem(itemId);
      setBidSummary(data);
      setBidAmount(String(Math.round(data.minimumNextBid || 100)));
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  useEffect(() => {
    document.title = 'Live Bidding Arena | Campus ReLoop';
    loadAuctions();
    const timer = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(timer);
  }, [user?.id, user?.allowCrossDepartmentFeed]);

  useEffect(() => {
    if (selectedId) {
      loadSelectedBids(selectedId);
    }
  }, [selectedId]);

  const handlePlaceBid = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/auth');
      return;
    }
    setBidError('');
    setSubmitting(true);
    try {
      const created = await api.placeBid(selectedId, Number(bidAmount));
      showToast(`Bid ₹${created.bidAmount} accepted by backend!`, 'success');
      await loadSelectedBids(selectedId);
      await loadAuctions();
    } catch (err) {
      setBidError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRunJvmSimulation = async (e) => {
    e.preventDefault();
    setSimRunning(true);
    try {
      const result = await api.simulateConcurrentBids({
        ...simForm,
        startingBid: Number(simForm.startingBid),
        buyer1Bid: Number(simForm.buyer1Bid),
        buyer2Bid: Number(simForm.buyer2Bid)
      });
      setSimResult(result);
      showToast('Real Java threads executed synchronized wait/notify/join!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSimRunning(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '2rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <span className="badge badge-cyan" style={{ marginBlockEnd: '0.45rem' }}>
            Concurrency-Safe Synchronized Bidding + Custom Exceptions
          </span>
          <h1 className="page-title">Live Bidding Arena</h1>
          <p className="page-subtitle">
            Submit concurrent offers processed safely by Java locks & MySQL pessimistic locking (<code className="mono">LowBallOfferException</code> & <code className="mono">ItemAlreadySoldException</code> enforced).
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '1.5rem', alignItems: 'start' }}>
        {/* Left: Active Auction Items */}
        <section className="glass-panel" style={{ padding: '1.25rem', display: 'grid', gap: '0.75rem' }}>
          <h2 style={{ fontSize: '1.15rem' }}>Active Auction Listings ({auctions.length})</h2>
          {auctions.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No active bidding items available right now.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.65rem' }}>
              {auctions.map((item) => {
                const isSelected = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="glass-card"
                    onClick={() => { setSelectedId(item.id); setBidError(''); }}
                    style={{
                      textAlign: 'left',
                      padding: '0.9rem',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      borderColor: isSelected ? 'var(--accent-indigo)' : undefined,
                      background: isSelected ? 'var(--bg-subtle)' : undefined
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <strong style={{ fontSize: '0.95rem' }}>{item.name}</strong>
                      <span className="badge badge-navy">{item.bidCount} bids</span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBlockStart: '0.25rem' }}>
                      Top Bid: <strong style={{ color: 'var(--accent-emerald)' }}>₹{item.highestBid > 0 ? item.highestBid.toFixed(0) : item.minimumNegotiableFloor.toFixed(0)}</strong>
                      {' · '}Ask: ₹{item.expectedPrice.toFixed(0)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Selected Auction Details & History */}
        {bidSummary && (
          <section className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gap: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h2 style={{ fontSize: '1.4rem' }}>{bidSummary.itemName}</h2>
                <Link to={`/items/${bidSummary.itemId}`} style={{ fontSize: '0.85rem' }}>View Full Condition Passport →</Link>
              </div>
              <span className="badge badge-amber">
                <Clock size={14} aria-hidden="true" />
                <span>{formatCountdown(bidSummary.biddingEndsAt)}</span>
              </span>
            </div>

            <div className="kpi-grid">
              <div className="glass-card" style={{ padding: '0.9rem' }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Current Highest Bid</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--accent-emerald)' }}>
                  {bidSummary.currentHighestBid > 0 ? `₹${Number(bidSummary.currentHighestBid).toFixed(2)}` : 'No bids yet'}
                </div>
              </div>
              <div className="glass-card" style={{ padding: '0.9rem' }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Minimum Next Bid</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                  ₹{Number(bidSummary.minimumNextBid).toFixed(2)}
                </div>
              </div>
              <div className="glass-card" style={{ padding: '0.9rem' }}>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Listing Status</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, marginBlockStart: '0.2rem' }}>{bidSummary.availabilityStatus}</div>
              </div>
            </div>

            {bidError && (
              <div role="alert" className="alert-error">
                <span>{bidError}</span>
              </div>
            )}

            {user && bidSummary.bids.length > 0 && (() => {
              const topBid = bidSummary.bids[0];
              const isLeading = topBid.bidderId === user.id && topBid.status === 'ACTIVE';
              const wasOutbid = !isLeading && bidSummary.bids.some((b) => b.bidderId === user.id && b.status === 'OUTBID');
              if (isLeading) {
                return (
                  <div className="glass-card mint-highlight" style={{ padding: '0.75rem 1rem', fontWeight: 600, fontSize: '0.88rem' }}>
                    You currently hold the leading highest bid (₹{Number(topBid.bidAmount).toFixed(2)})!
                  </div>
                );
              }
              if (wasOutbid) {
                return (
                  <div role="status" className="glass-card" style={{ padding: '0.75rem 1rem', background: 'rgba(245, 158, 11, 0.16)', borderColor: 'rgba(245, 158, 11, 0.36)', color: 'var(--accent-amber)', fontWeight: 600, fontSize: '0.88rem' }}>
                    You were outbid on this auction! Place at least ₹{Number(bidSummary.minimumNextBid).toFixed(0)} to reclaim the lead (outbid alert sent to Notifications).
                  </div>
                );
              }
              return null;
            })()}

            <form onSubmit={handlePlaceBid} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'end' }}>
              <div className="field" style={{ flex: '1 1 200px' }}>
                <label htmlFor="arena-bid">Your Bid Amount (₹)</label>
                <input
                  id="arena-bid"
                  type="number"
                  min="1"
                  step="1"
                  required
                  className="input-control"
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-cyan" disabled={submitting}>
                <Gavel size={16} aria-hidden="true" />
                <span>{submitting ? 'Submitting...' : user ? 'Submit Live Bid' : 'Sign In to Bid'}</span>
              </button>
            </form>

            <div>
              <h3 style={{ fontSize: '1.05rem', marginBlockEnd: '0.65rem' }}>Bidding History</h3>
              {bidSummary.bids.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>Be the first student to place a bid on this resource.</p>
              ) : (
                <div className="table-wrapper" tabIndex={0} role="region" aria-label="Bidding history table">
                  <table className="cr-table">
                    <thead>
                      <tr>
                        <th scope="col">Bidder</th>
                        <th scope="col">USN / Dept</th>
                        <th scope="col">Amount</th>
                        <th scope="col">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bidSummary.bids.map((b) => (
                        <tr key={b.id}>
                          <td>{b.bidderName}</td>
                          <td className="mono">{b.bidderUsn} • {b.bidderDepartment}</td>
                          <td style={{ fontWeight: 700 }}>₹{Number(b.bidAmount).toFixed(2)}</td>
                          <td>
                            <span className={`badge ${b.status === 'ACTIVE' ? 'badge-emerald' : b.status === 'OUTBID' ? 'badge-amber' : 'badge-navy'}`}>
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Real JVM Multithreading Lab (Module 4 Requirement) */}
      <section className="glass-panel" style={{ padding: '1.5rem', display: 'grid', gap: '1.1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <Cpu size={20} color="#047857" aria-hidden="true" />
          <div>
            <h2 style={{ fontSize: '1.3rem' }}>Java Multithreaded Concurrency Lab (Backend JVM Execution)</h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Triggers real Java threads (<code className="mono">StudentBuyerThread1</code>, <code className="mono">StudentBuyerThread2</code>, <code className="mono">SellerReviewThread</code>) with <code className="mono">synchronized</code>, <code className="mono">wait()</code>, <code className="mono">notifyAll()</code>, and <code className="mono">join()</code> on <code className="mono">SharedBiddingBoard</code>.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleRunJvmSimulation}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.75rem', alignItems: 'end' }}
        >
          <div className="field">
            <label htmlFor="sim-book">Book Title</label>
            <input id="sim-book" type="text" className="input-control" value={simForm.bookTitle} onChange={(e) => setSimForm({ ...simForm, bookTitle: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="sim-b1">Buyer 1 Bid (₹)</label>
            <input id="sim-b1" type="number" className="input-control" value={simForm.buyer1Bid} onChange={(e) => setSimForm({ ...simForm, buyer1Bid: Number(e.target.value) })} />
          </div>
          <div className="field">
            <label htmlFor="sim-b2">Buyer 2 Bid (₹)</label>
            <input id="sim-b2" type="number" className="input-control" value={simForm.buyer2Bid} onChange={(e) => setSimForm({ ...simForm, buyer2Bid: Number(e.target.value) })} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={simRunning}>
            <Play size={16} aria-hidden="true" />
            <span>{simRunning ? 'Executing JVM Threads...' : 'Run Synchronized Thread Demo'}</span>
          </button>
        </form>

        {simResult && (
          <div className="glass-card" style={{ padding: '1rem', display: 'grid', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
              <strong style={{ color: 'var(--accent-emerald)' }}>
                Winning Bid: ₹{Number(simResult.winningBid).toFixed(2)} by {simResult.winningBidder}
              </strong>
              <span className="badge badge-cyan mono">Real Thread Names Logged</span>
            </div>
            <pre className="mono" style={{ margin: 0, padding: '0.85rem', borderRadius: '10px', background: '#0B1F3A', color: '#E2E8F0', fontSize: '0.82rem', overflowX: 'auto' }}>
              {simResult.threadLogs.join('\n')}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}
