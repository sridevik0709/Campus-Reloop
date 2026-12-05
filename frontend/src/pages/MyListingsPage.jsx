import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Edit3, Gavel, MessageSquare, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';

export default function MyListingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [listings, setListings] = useState([]);
  const [incomingInquiries, setIncomingInquiries] = useState([]);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const editDialogRef = useRef(null);
  const bidsDialogRef = useRef(null);

  const [editItem, setEditItem] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', expectedPrice: '', condition: 'GOOD', description: '' });
  const [itemBids, setItemBids] = useState(null);

  const loadListings = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [data, inqList] = await Promise.all([api.getMyListings(), api.getMyInquiries()]);
      setListings(data);
      setIncomingInquiries(inqList.filter((i) => i.recipientId === user.id));
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleInquiryDecision = async (inqId, status) => {
    try {
      const updated = await api.respondToInquiry(inqId, {
        status,
        sellerReply: replyDrafts[inqId] || ''
      });
      showToast(`Inquiry marked as ${updated.status}.`, 'success');
      await loadListings();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  useEffect(() => {
    document.title = 'My Listings | Campus ReLoop';
    loadListings();
  }, [user]);

  const openEditModal = (item) => {
    setEditItem(item);
    setEditForm({
      name: item.name,
      expectedPrice: String(item.expectedPrice),
      condition: item.condition,
      description: item.description || ''
    });
    editDialogRef.current?.showModal();
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await api.updateItem(editItem.id, {
        name: editForm.name,
        expectedPrice: Number(editForm.expectedPrice),
        condition: editForm.condition,
        description: editForm.description
      });
      editDialogRef.current?.close();
      showToast('Listing updated successfully!', 'success');
      await loadListings();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkSold = async (item) => {
    try {
      await api.markAsSold(item.id);
      showToast(`"${item.name}" marked as SOLD.`, 'success');
      await loadListings();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await api.deleteItem(target.id);
      showToast(`Removed "${target.name}".`, 'info');
      await loadListings();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const openBidsModal = async (item) => {
    try {
      const data = await api.getBidsForItem(item.id);
      setItemBids(data);
      bidsDialogRef.current?.showModal();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleAcceptBid = async (bidId) => {
    try {
      const res = await api.acceptBid(bidId);
      bidsDialogRef.current?.close();
      showToast(res.message, 'success');
      await loadListings();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (!user) {
    return (
      <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
        <h1 className="page-title">My Seller Listings</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Sign in to edit, mark sold, delete, or accept bids on your listings.</p>
        <Link to="/auth" className="btn btn-cyan">Sign In</Link>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gap: '1.75rem' }}>
      <div className="page-header" style={{ marginBlockEnd: 0 }}>
        <div>
          <h1 className="page-title">My Academic Listings</h1>
          <p className="page-subtitle">Manage your active resources, edit prices, mark items sold, or accept top student bids.</p>
        </div>
        <Link to="/add-resource" className="btn btn-cyan">
          <Plus size={16} aria-hidden="true" />
          <span>Add Resource</span>
        </Link>
      </div>

      {error && (
        <div role="alert" className="alert-error">
          <span>Failed to load your listings: {error}</span>
          <button type="button" className="btn btn-ghost" style={{ minBlockSize: 36 }} onClick={loadListings}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>Loading your listings...</div>
      ) : listings.length === 0 ? (
        <div className="glass-panel" style={{ padding: '2.5rem', textAlign: 'center', display: 'grid', gap: '1rem', justifyItems: 'center' }}>
          <h2>You have no listings yet</h2>
          <Link to="/add-resource" className="btn btn-primary">Upload Your First Textbook or Lab Kit</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {listings.map((item) => {
            const isAvailable = item.availabilityStatus === 'AVAILABLE';
            return (
              <article key={item.id} className="glass-card" style={{ padding: '1.25rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                <div style={{ display: 'grid', gap: '0.35rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span className={`badge ${isAvailable ? 'badge-emerald' : 'badge-slate'}`}>{item.availabilityStatus}</span>
                    <span className="badge badge-navy">{item.category}</span>
                    <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Shelf[{item.shelfRow}][{item.shelfCol}]
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.15rem' }}>
                    <Link to={`/items/${item.id}`} style={{ color: 'var(--text-primary)' }}>{item.name}</Link>
                  </h2>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    {item.donation ? 'FREE Donation' : `Price: ₹${Number(item.expectedPrice).toFixed(2)}`}
                    {' · '}Condition: {item.condition}
                    {' · '}Bids: {item.bidCount}
                  </p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => openBidsModal(item)}>
                    <Gavel size={15} aria-hidden="true" />
                    <span>View Bids ({item.bidCount})</span>
                  </button>
                  {isAvailable && (
                    <>
                      <button type="button" className="btn btn-ghost" onClick={() => openEditModal(item)}>
                        <Edit3 size={15} aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button type="button" className="btn btn-primary" onClick={() => handleMarkSold(item)}>
                        <CheckCircle2 size={15} aria-hidden="true" />
                        <span>Mark Sold</span>
                      </button>
                    </>
                  )}
                  <button type="button" className="btn btn-danger" onClick={() => setDeleteTarget(item)}>
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Edit Listing Native <dialog> */}
      <dialog ref={editDialogRef} className="cr-dialog" aria-labelledby="edit-dialog-title">
        <div className="dialog-body">
          <h1 id="edit-dialog-title" style={{ fontSize: '1.25rem' }}>Edit Listing</h1>
          <form onSubmit={handleSaveEdit} className="form-grid">
            <div className="field">
              <label htmlFor="edit-name">Item Name</label>
              <input id="edit-name" className="input-control" required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            </div>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="edit-price">Selling Price (₹)</label>
                <input id="edit-price" type="number" min="0" className="input-control" required value={editForm.expectedPrice} onChange={(e) => setEditForm({ ...editForm, expectedPrice: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="edit-cond">Condition</label>
                <select id="edit-cond" className="select-control" value={editForm.condition} onChange={(e) => setEditForm({ ...editForm, condition: e.target.value })}>
                  <option value="LIKE_NEW">LIKE_NEW</option>
                  <option value="GOOD">GOOD</option>
                  <option value="ANNOTATED">ANNOTATED</option>
                  <option value="EXAM_READY">EXAM_READY</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="edit-desc">Description</label>
              <textarea id="edit-desc" className="textarea-control" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button type="button" className="btn btn-ghost" onClick={() => editDialogRef.current?.close()}>Cancel</button>
              <button type="submit" className="btn btn-cyan">Save Changes</button>
            </div>
          </form>
        </div>
      </dialog>

      {/* View Bids Native <dialog> */}
      <dialog ref={bidsDialogRef} className="cr-dialog" aria-labelledby="bids-dialog-title">
        <div className="dialog-body">
          <h1 id="bids-dialog-title" style={{ fontSize: '1.25rem' }}>
            Bids for {itemBids?.itemName}
          </h1>
          {!itemBids?.bids?.length ? (
            <p style={{ color: 'var(--text-secondary)' }}>No bids have been placed on this listing yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.65rem' }}>
              {itemBids.bids.map((b) => (
                <div key={b.id} className="glass-card" style={{ padding: '0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                  <div>
                    <strong>₹{Number(b.bidAmount).toFixed(2)}</strong> — {b.bidderName} ({b.bidderUsn})
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Status: {b.status}</div>
                  </div>
                  {b.status === 'ACTIVE' && itemBids.availabilityStatus === 'AVAILABLE' && (
                    <button type="button" className="btn btn-cyan" style={{ minBlockSize: 36 }} onClick={() => handleAcceptBid(b.id)}>
                      Accept Bid
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={() => bidsDialogRef.current?.close()}>Close</button>
          </div>
        </div>
      </dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Listing?"
        message={`Are you sure you want to delete "${deleteTarget?.name}" from the marketplace and 2D ShelfMatrix?`}
        confirmLabel="Remove Listing"
        destructive
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />

      {user && (
        <section style={{ display: 'grid', gap: '0.9rem' }}>
          <h2 style={{ fontSize: '1.3rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <MessageSquare size={19} color="#047857" aria-hidden="true" />
            <span>Incoming Purchase Requests &amp; Buyer Messages ({incomingInquiries.length})</span>
          </h2>
          {incomingInquiries.length === 0 ? (
            <div className="glass-card" style={{ padding: '1.25rem', color: 'var(--text-muted)' }}>
              No buyer inquiries or purchase requests received yet.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '0.85rem' }}>
              {incomingInquiries.map((inq) => (
                <article key={inq.id} className="glass-panel" style={{ padding: '1.15rem', display: 'grid', gap: '0.65rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <Link to={`/items/${inq.itemId}`} style={{ fontWeight: 700 }}>{inq.itemName}</Link>
                      <span style={{ marginInlineStart: '0.5rem', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                        from {inq.senderName} ({inq.senderUsn} • {inq.senderDepartment})
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
                      <span className="badge badge-navy">{inq.inquiryType === 'PURCHASE_REQUEST' ? 'Purchase Request' : 'Buyer Message'}</span>
                      {inq.offeredPrice != null && <span className="badge badge-cyan">Offer: ₹{Number(inq.offeredPrice).toFixed(0)}</span>}
                      <span className={`badge ${inq.status === 'ACCEPTED' ? 'badge-emerald' : inq.status === 'DECLINED' ? 'badge-slate' : 'badge-amber'}`}>{inq.status}</span>
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.92rem' }}>"{inq.message}"</p>
                  {inq.sellerReply && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--accent-indigo)' }}>
                      <strong>Your Reply:</strong> {inq.sellerReply}
                    </div>
                  )}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', alignItems: 'center' }}>
                    <input
                      type="text"
                      className="input-control"
                      style={{ flex: '1 1 240px', minBlockSize: 38 }}
                      placeholder="Write a reply / campus pickup spot..."
                      value={replyDrafts[inq.id] ?? inq.sellerReply ?? ''}
                      onChange={(e) => setReplyDrafts({ ...replyDrafts, [inq.id]: e.target.value })}
                    />
                    <button type="button" className="btn btn-primary" style={{ minBlockSize: 38 }} onClick={() => handleInquiryDecision(inq.id, 'REPLIED')}>Reply</button>
                    {inq.inquiryType === 'PURCHASE_REQUEST' && inq.status === 'OPEN' && (
                      <>
                        <button type="button" className="btn btn-cyan" style={{ minBlockSize: 38 }} onClick={() => handleInquiryDecision(inq.id, 'ACCEPTED')}>Accept Request</button>
                        <button type="button" className="btn btn-danger" style={{ minBlockSize: 38 }} onClick={() => handleInquiryDecision(inq.id, 'DECLINED')}>Decline</button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
