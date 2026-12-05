import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Receipt } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MyPurchasesPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPurchases = () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    api.getDashboard()
      .then((data) => {
        const allTx = data.recentTransactions || [];
        setTransactions(allTx.filter((t) => (t.buyerId != null ? t.buyerId === user.id : t.buyerName === user.name)));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    document.title = 'My Purchases | Campus ReLoop';
    loadPurchases();
  }, [user]);

  if (!user) {
    return (
      <div className="glass-panel" style={{ padding: '2.25rem', textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
        <h1 className="page-title">My Purchases</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Sign in to view your purchased textbooks, lab kits, and claimed donations.</p>
        <Link to="/auth" className="btn btn-primary">Student Login</Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <span className="badge badge-cyan" style={{ marginBlockEnd: '0.45rem' }}>
            <Receipt size={13} aria-hidden="true" /> Buyer History
          </span>
          <h1 className="page-title">My Purchases &amp; Claimed Resources</h1>
          <p className="page-subtitle">Real transactions recorded in MySQL where you were the buyer or donation recipient.</p>
        </div>
        <Link to="/marketplace" className="btn btn-primary">Browse Marketplace</Link>
      </div>

      {error && (
        <div role="alert" className="alert-error">
          <span>{error}</span>
          <button type="button" className="btn btn-ghost" style={{ minBlockSize: 36 }} onClick={loadPurchases}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>Loading your purchases...</div>
      ) : transactions.length === 0 ? (
        <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', display: 'grid', gap: '0.85rem', justifyItems: 'center' }}>
          <p style={{ color: 'var(--text-secondary)' }}>You have not purchased or claimed any marketplace items yet.</p>
          <Link to="/marketplace" className="btn btn-ghost">Explore Available Items</Link>
        </div>
      ) : (
        <div className="table-wrapper" tabIndex={0} role="region" aria-label="My purchases table">
          <table className="cr-table">
            <thead>
              <tr>
                <th scope="col">Resource</th>
                <th scope="col">Type</th>
                <th scope="col">Seller</th>
                <th scope="col">Price Paid</th>
                <th scope="col">Saved</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td><Link to={`/items/${tx.itemId}`}>{tx.itemName}</Link></td>
                  <td><span className="badge badge-navy">{tx.transactionType}</span></td>
                  <td>{tx.sellerName}</td>
                  <td>₹{Number(tx.finalPrice).toFixed(2)}</td>
                  <td style={{ color: 'var(--accent-emerald)', fontWeight: 600 }}>₹{Number(tx.savings).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
