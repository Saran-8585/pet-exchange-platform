import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { requestService } from '../services/request.service';
import { offerService } from '../services/offer.service';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { StatusBadge, CareTypeBadge } from '../components/common/Badge';
import { Avatar } from '../components/common/Avatar';
import { Pagination } from '../components/common/Pagination';
import { EmptyState } from '../components/common/EmptyState';
import { CardSkeleton } from '../components/common/Skeleton';
import { formatDate } from '../utils/helpers';
import './MyRequests.css';

export const MyRequests = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState('posted');
  const [posted, setPosted] = useState([]);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const fetchPosted = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await requestService.getMy({ page, limit: 12 });
      setPosted(data.data || []);
      setPagination(data.pagination);
    } catch (e) { setPosted([]); }
    setLoading(false);
  }, [page]);

  const fetchOffers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await offerService.getMy({ page, limit: 12 });
      setOffers(data.data || []);
      setPagination(data.pagination);
    } catch (e) { setOffers([]); }
    setLoading(false);
  }, [page]);

  useEffect(() => {
    if (tab === 'posted') fetchPosted();
    else fetchOffers();
  }, [tab, fetchPosted, fetchOffers]);

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="myrequests-header">
          <h1 className="page-title">My Requests</h1>
          <Link to="/requests/new"><Button>Post New Request</Button></Link>
        </div>

        <div className="myrequests-tabs">
          <button className={`tab ${tab === 'posted' ? 'tab-active' : ''}`} onClick={() => { setTab('posted'); setPage(1); }}>
            Posted
          </button>
          <button className={`tab ${tab === 'offers' ? 'tab-active' : ''}`} onClick={() => { setTab('offers'); setPage(1); }}>
            Offers Sent
          </button>
        </div>

        {loading ? (
          <div className="grid grid-2">{[1,2,3,4].map(i => <CardSkeleton key={i} />)}</div>
        ) : tab === 'posted' ? (
          posted.length === 0 ? (
            <EmptyState title="No requests posted" description="You haven't posted any care requests yet" actionLabel="Post a Request" onAction={() => navigate('/requests/new')} />
          ) : (
            <div className="grid grid-2">
              {posted.map(req => (
                <Card key={req._id} hover className="myrequest-card" onClick={() => navigate(`/requests/${req._id}`)}>
                  <div className="myrequest-top">
                    <StatusBadge status={req.status} />
                    <span className="text-xs text-muted">{formatDate(req.startDate)}</span>
                  </div>
                  <div className="myrequest-pet">
                    <Avatar name={req.petId?.name} size="sm" />
                    <span className="text-sm font-medium">{req.petId?.name}</span>
                    <span className="text-xs text-muted">{req.petId?.species}</span>
                  </div>
                  <p className="myrequest-desc">{req.description?.substring(0, 80)}...</p>
                  <div className="myrequest-caretypes">
                    {req.careType?.map(ct => <CareTypeBadge key={ct} type={ct} />)}
                  </div>
                </Card>
              ))}
            </div>
          )
        ) : (
          offers.length === 0 ? (
            <EmptyState title="No offers sent" description="You haven't offered to help with any requests yet" actionLabel="Browse Requests" onAction={() => navigate('/requests')} />
          ) : (
            <div className="grid grid-2">
              {offers.map(offer => (
                <Card key={offer._id} hover className="myrequest-card" onClick={() => navigate(`/requests/${offer.requestId?._id}`)}>
                  <div className="myrequest-top">
                    <StatusBadge status={offer.status} />
                    <span className="text-xs text-muted">{formatDate(offer.createdAt)}</span>
                  </div>
                  <div className="myrequest-pet">
                    <Avatar name={offer.requestId?.petId?.name} size="sm" />
                    <span className="text-sm font-medium">{offer.requestId?.petId?.name}</span>
                    <span className="text-xs text-muted">{offer.requestId?.petId?.species}</span>
                  </div>
                  <p className="myrequest-desc">{offer.requestId?.description?.substring(0, 80)}...</p>
                  <div className="myrequest-caretypes">
                    {offer.requestId?.careType?.map(ct => <CareTypeBadge key={ct} type={ct} />)}
                  </div>
                </Card>
              ))}
            </div>
          )
        )}

        {pagination && (
          <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} limit={12} onPageChange={setPage} />
        )}
      </div>
    </div>
  );
};

export default MyRequests;
