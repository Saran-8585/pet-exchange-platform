import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { requestService } from '../services/request.service';
import { offerService } from '../services/offer.service';
import { reviewService } from '../services/review.service';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Avatar } from '../components/common/Avatar';
import { Badge, CareTypeBadge, StatusBadge } from '../components/common/Badge';
import { StarRating } from '../components/common/StarRating';
import { Spinner } from '../components/common/Spinner';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { formatDate, formatDateTime, getTrustLevel } from '../utils/helpers';
import { offerMessageRule } from '../utils/validators';
import './RequestDetail.css';

export const RequestDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [offerMsg, setOfferMsg] = useState('');
  const [offerError, setOfferError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [myOffers, setMyOffers] = useState([]);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRole, setReviewRole] = useState('Poster');
  const [confirmAction, setConfirmAction] = useState(null);
  const [reviews, setReviews] = useState([]);

  const isPoster = user && request && request.posterId?._id === user.userId;
  const isOpen = request?.status === 'Open';
  const isInProgress = request?.status === 'In Progress';
  const isCompleted = request?.status === 'Completed';
  const alreadyOffered = myOffers.length > 0;

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const { data } = await requestService.getById(id);
        setRequest(data.data);

        if (user) {
          try {
            const myOffersRes = await offerService.getMy({ status: 'Pending' });
            const my = myOffersRes.data.data?.filter(o => o.requestId?._id === id) || [];
            setMyOffers(my);
          } catch (e) { /* ignore */ }

          if (data.data.status === 'Completed') {
            try {
              const reviewRes = await reviewService.getExchangeReviews(id);
              setReviews(reviewRes.data.data || []);
            } catch (e) { /* ignore */ }
          }
        }
      } catch (e) {
        toastError('Request not found');
        navigate('/requests');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const fetchOffers = async () => {
    try {
      const { data } = await offerService.getByRequest(id);
      setOffers(data.data || []);
    } catch (e) { /* ignore */ }
  };

  const handleOfferSubmit = async (e) => {
    e.preventDefault();
    if (!user) { navigate('/login', { state: { from: `/requests/${id}` } }); return; }
    if (offerMsg.length < 30) { setOfferError('Message must be at least 30 characters'); return; }
    setSubmitting(true);
    setOfferError('');
    try {
      await offerService.create({ requestId: id, message: offerMsg });
      success('Offer submitted successfully!');
      setOfferMsg('');
      const myOffersRes = await offerService.getMy({ status: 'Pending' });
      setMyOffers(myOffersRes.data.data?.filter(o => o.requestId?._id === id) || []);
    } catch (err) {
      setOfferError(err.response?.data?.message || 'Failed to submit offer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptOffer = async (offerId) => {
    try {
      await offerService.accept(offerId);
      success('Offer accepted! The exchange is now in progress.');
      setRequest(prev => ({ ...prev, status: 'In Progress' }));
      fetchOffers();
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to accept offer');
    }
  };

  const handleDeclineOffer = async (offerId) => {
    try {
      await offerService.decline(offerId);
      success('Offer declined');
      fetchOffers();
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to decline offer');
    }
  };

  const handleCancelRequest = async () => {
    try {
      await requestService.cancel(id);
      success('Request cancelled');
      setRequest(prev => ({ ...prev, status: 'Cancelled' }));
      setConfirmAction(null);
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to cancel');
    }
  };

  const handleCompleteRequest = async () => {
    try {
      await requestService.complete(id);
      success('Exchange completed! Please leave a review.');
      setRequest(prev => ({ ...prev, status: 'Completed' }));
      setConfirmAction(null);
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to complete');
    }
  };

  const handleWithdrawOffer = async (offerId) => {
    try {
      await offerService.withdraw(offerId);
      success('Offer withdrawn');
      setMyOffers([]);
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to withdraw');
    }
  };

  const handleReviewSubmit = async () => {
    try {
      await reviewService.create({ exchangeId: id, rating: reviewRating, comment: reviewComment });
      success('Review submitted!');
      setShowReviewModal(false);
      setReviewComment('');
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to submit review');
    }
  };

  const hasReviewed = reviews.some(r => r.reviewerId?._id === user?.userId);

  const handleLoadOffers = () => {
    if (!isPoster) return;
    fetchOffers();
  };

  useEffect(() => {
    if (isPoster && isOpen) fetchOffers();
  }, [isPoster, isOpen]);

  if (loading) return <div className="page-wrapper container"><Spinner size="lg" /></div>;
  if (!request) return null;

  const poster = request.posterId || {};
  const pet = request.petId || {};

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="request-detail-layout">
          <div className="detail-main">
            <div className="detail-header">
              <div className="detail-header-top">
                <h1>{pet.name} needs {request.careType?.[0]}</h1>
                <StatusBadge status={request.status} />
              </div>
              <div className="detail-meta">
                <span>📅 {formatDate(request.startDate)} - {formatDate(request.endDate)}</span>
                {request.startTime && <span>⏰ {request.startTime}</span>}
                <span>📍 {request.city}{request.neighbourhood ? `, ${request.neighbourhood}` : ''}</span>
                <span>👁️ {request.viewCount} views</span>
              </div>
            </div>

            <Card className="detail-section">
              <h3>About This Request</h3>
              <p className="detail-description">{request.description}</p>

              <div className="detail-care-types">
                <strong>Care needed:</strong>
                <div className="flex gap-xs" style={{ flexWrap: 'wrap' }}>
                  {request.careType?.map(ct => <CareTypeBadge key={ct} type={ct} />)}
                </div>
              </div>

              <div className="detail-exchange">
                <strong>Exchange Type:</strong> {request.exchangeType}
              </div>

              <div className="detail-offer">
                <strong>What {poster.name?.split(' ')[0]} offers:</strong>
                <p>{request.whatIOffer}</p>
              </div>
            </Card>

            <Card className="detail-section">
              <h3>About {pet.name}</h3>
              <div className="pet-detail-grid">
                <div><strong>Species:</strong> {pet.species}</div>
                {pet.breed && <div><strong>Breed:</strong> {pet.breed}</div>}
                <div><strong>Age:</strong> {pet.age} years</div>
                <div><strong>Gender:</strong> {pet.gender}</div>
                {pet.size && <div><strong>Size:</strong> {pet.size}</div>}
                <div><strong>Vaccinated:</strong> {pet.vaccinated ? 'Yes' : 'No'}</div>
              </div>
              {pet.description && <p className="pet-desc">{pet.description}</p>}
              {pet.specialNeeds && (
                <div className="pet-special">
                  <strong>Special Needs:</strong> {pet.specialNeeds}
                </div>
              )}
              {pet.friendlyWith?.length > 0 && (
                <div className="pet-friendly">
                  <strong>Friendly with:</strong>
                  {pet.friendlyWith.map(f => <Badge key={f} variant="success">{f}</Badge>)}
                </div>
              )}
              {pet.photos?.length > 0 && (
                <div className="pet-photos">
                  {pet.photos.map((p, i) => (
                    <img key={i} src={p} alt={`${pet.name} ${i + 1}`} className="pet-photo" />
                  ))}
                </div>
              )}
            </Card>

            {isCompleted && reviews.length > 0 && (
              <Card className="detail-section">
                <h3>Reviews</h3>
                <p className="text-xs text-muted mb-md">Reviews cannot be edited or deleted.</p>
                {reviews.map(r => (
                  <div key={r._id} className="review-item">
                    <div className="review-header">
                      <Avatar name={r.reviewerId?.name} size="sm" />
                      <div>
                        <strong className="text-sm">{r.reviewerId?.name}</strong>
                        <StarRating rating={r.rating} size="sm" />
                      </div>
                    </div>
                    <p className="review-comment">{r.comment}</p>
                  </div>
                ))}
              </Card>
            )}

            {isCompleted && user && !hasReviewed && (
              <Card className="detail-section">
                <h3>Leave a Review</h3>
                <p className="text-sm text-muted mb-md">Rate your experience with this exchange</p>
                <div className="review-form">
                  <StarRating rating={reviewRating} interactive onChange={setReviewRating} size="lg" showValue />
                  <textarea className="review-textarea" placeholder="Share your experience (10-300 characters)..."
                    value={reviewComment} onChange={e => setReviewComment(e.target.value)} maxLength={300} rows={3}
                  />
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted">{reviewComment.length}/300</span>
                    <Button onClick={handleReviewSubmit} disabled={reviewComment.length < 10}>Submit Review</Button>
                  </div>
                </div>
              </Card>
            )}
          </div>

          <aside className="detail-sidebar">
            <Card className="sidebar-card">
              <h4>Posted by</h4>
              <Link to={`/profile/${poster._id}`} className="poster-profile">
                <Avatar src={poster.profilePhoto} name={poster.name} size="lg" />
                <div>
                  <strong>{poster.name}</strong>
                  <div className="trust-score" style={{ color: `var(--color-trust-${getTrustLevel(poster.trustScore)})` }}>
                    Trust: {poster.trustScore}
                  </div>
                  <div className="text-xs text-muted">{poster.city}</div>
                </div>
              </Link>
              {poster.badges?.length > 0 && (
                <div className="poster-badges">
                  {poster.badges.map(b => <Badge key={b} variant="primary">{b}</Badge>)}
                </div>
              )}
              <div className="poster-stats">
                <span>⭐ {poster.avgRating?.toFixed(1)}</span>
                <span>{poster.totalReviews} reviews</span>
              </div>
            </Card>

            {isPoster && isOpen && (
              <Card className="sidebar-card">
                <h4>Manage Request</h4>
                <div className="sidebar-actions">
                  <Link to={`/requests/new?edit=${id}`}><Button variant="outline" size="sm">Edit</Button></Link>
                  <Button variant="danger" size="sm" onClick={() => setConfirmAction('cancel')}>Cancel</Button>
                </div>
              </Card>
            )}

            {isPoster && isInProgress && (
              <Card className="sidebar-card">
                <h4>Exchange Actions</h4>
                <p className="text-sm text-muted mb-sm">Exchange is in progress.</p>
                <Button onClick={() => setConfirmAction('complete')} variant="success">Mark Complete</Button>
              </Card>
            )}

            {isPoster && isOpen && (
              <Card className="sidebar-card">
                <div className="sidebar-header">
                  <h4>Offers ({offers.length})</h4>
                  <button className="refresh-btn" onClick={fetchOffers}>Refresh</button>
                </div>
                {offers.length === 0 ? (
                  <p className="text-sm text-muted">No offers yet.</p>
                ) : (
                  offers.map(offer => (
                    <div key={offer._id} className="offer-item">
                      <div className="offer-user">
                        <Avatar name={offer.offererId?.name} size="sm" />
                        <div>
                          <strong className="text-sm">{offer.offererId?.name}</strong>
                          <div className="text-xs text-muted">Trust: {offer.offererId?.trustScore}</div>
                        </div>
                        <StatusBadge status={offer.status} />
                      </div>
                      <p className="offer-msg">{offer.message}</p>
                      {offer.status === 'Pending' && (
                        <div className="offer-actions">
                          <Button size="sm" variant="success" onClick={() => handleAcceptOffer(offer._id)}>Accept</Button>
                          <Button size="sm" variant="ghost" onClick={() => handleDeclineOffer(offer._id)}>Decline</Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </Card>
            )}

            {!isPoster && isOpen && user && (
              <Card className="sidebar-card">
                {alreadyOffered ? (
                  <>
                    <h4>Your Offer</h4>
                    <p className="text-sm text-muted mb-sm">You have submitted an offer for this request.</p>
                    <StatusBadge status={myOffers[0]?.status} />
                    {myOffers[0]?.status === 'Pending' && (
                      <Button variant="ghost" size="sm" className="mt-sm"
                        onClick={() => handleWithdrawOffer(myOffers[0]._id)}>Withdraw</Button>
                    )}
                  </>
                ) : (
                  <>
                    <h4>Offer Your Help</h4>
                    <form onSubmit={handleOfferSubmit}>
                      <textarea className="offer-textarea" placeholder="Tell them why you'd be a great fit (min 30 characters)..."
                        value={offerMsg} onChange={e => { setOfferMsg(e.target.value); setOfferError(''); }}
                        maxLength={500} rows={4}
                      />
                      {offerError && <span className="input-error-text">{offerError}</span>}
                      <div className="flex justify-between items-center mt-sm">
                        <span className="text-xs text-muted">{offerMsg.length}/500</span>
                        <Button type="submit" loading={submitting} size="sm">Submit Offer</Button>
                      </div>
                    </form>
                  </>
                )}
              </Card>
            )}

            {!isPoster && !user && (
              <Card className="sidebar-card">
                <h4>Want to help?</h4>
                <p className="text-sm text-muted mb-sm">Login to submit an offer for this request.</p>
                <Link to="/login"><Button size="sm">Login</Button></Link>
              </Card>
            )}
          </aside>
        </div>
      </div>

      <ConfirmDialog
        isOpen={confirmAction === 'cancel'}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleCancelRequest}
        title="Cancel Request"
        message="Are you sure you want to cancel this request? This cannot be undone."
        confirmText="Cancel Request"
      />

      <ConfirmDialog
        isOpen={confirmAction === 'complete'}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleCompleteRequest}
        title="Complete Exchange"
        message="Mark this exchange as complete? Both parties will be notified to leave a review."
        variant="success"
        confirmText="Complete"
      />
    </div>
  );
};

export default RequestDetail;
