import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { requestService } from '../services/request.service';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { StatusBadge, CareTypeBadge } from '../components/common/Badge';
import { Avatar } from '../components/common/Avatar';
import { Pagination } from '../components/common/Pagination';
import { Spinner } from '../components/common/Spinner';
import { EmptyState } from '../components/common/EmptyState';
import { CardSkeleton } from '../components/common/Skeleton';
import { formatDate } from '../utils/helpers';
import { CARE_TYPES, URGENCY } from '../utils/constants';
import './BrowseRequests.css';

export const BrowseRequests = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState(null);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [city, setCity] = useState(searchParams.get('city') || '');
  const [careType, setCareType] = useState(searchParams.get('careType') || '');
  const [urgency, setUrgency] = useState(searchParams.get('urgency') || '');
  const [species, setSpecies] = useState(searchParams.get('species') || '');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 300);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 12, excludeMine: false };
      if (debouncedSearch) params.search = debouncedSearch;
      if (city) params.city = city;
      if (careType) params.careType = careType;
      if (urgency) params.urgency = urgency;
      if (species) params.species = species;
      if (sortBy === 'startDate') params.sortBy = 'startDate';
      else if (sortBy === 'urgency') params.sortBy = 'urgency';
      else params.sortBy = 'createdAt';

      const { data } = await requestService.list(params);
      setRequests(data.data || []);
      setPagination(data.pagination);
    } catch (e) {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, city, careType, urgency, species, sortBy]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  useEffect(() => {
    const params = {};
    if (search) params.search = search;
    if (city) params.city = city;
    if (careType) params.careType = careType;
    if (urgency) params.urgency = urgency;
    if (species) params.species = species;
    setSearchParams(params, { replace: true });
  }, [search, city, careType, urgency, species]);

  const clearFilters = () => {
    setSearch(''); setCity(''); setCareType(''); setUrgency(''); setSpecies(''); setPage(1);
  };

  const hasFilters = search || city || careType || urgency || species;

  return (
    <div className="browse-page page-wrapper">
      <div className="container">
        <div className="browse-header">
          <div>
            <h1 className="page-title">Browse Care Requests</h1>
            <p className="page-subtitle">Find pets needing care in your community</p>
          </div>
          {user && (
            <Button onClick={() => navigate('/requests/new')}>Post a Request</Button>
          )}
        </div>

        <div className="browse-layout">
          <aside className={`browse-filters ${filtersOpen ? 'filters-open' : ''}`}>
            <div className="filters-header">
              <h3>Filters</h3>
              <button className="filters-toggle-mobile" onClick={() => setFiltersOpen(false)}>&times;</button>
            </div>

            <div className="filter-group">
              <label className="filter-label">Search</label>
              <input className="filter-input" placeholder="Search requests..." value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>

            <div className="filter-group">
              <label className="filter-label">City</label>
              <input className="filter-input" placeholder="Mumbai, Delhi..." value={city}
                onChange={e => { setCity(e.target.value); setPage(1); }} />
            </div>

            <div className="filter-group">
              <label className="filter-label">Care Type</label>
              <select className="filter-select" value={careType}
                onChange={e => { setCareType(e.target.value); setPage(1); }}>
                <option value="">All Types</option>
                {CARE_TYPES.map(ct => <option key={ct} value={ct}>{ct}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Urgency</label>
              <select className="filter-select" value={urgency}
                onChange={e => { setUrgency(e.target.value); setPage(1); }}>
                <option value="">All</option>
                {URGENCY.map(u => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <label className="filter-label">Pet Species</label>
              <select className="filter-select" value={species}
                onChange={e => { setSpecies(e.target.value); setPage(1); }}>
                <option value="">All Species</option>
                {['Dog', 'Cat', 'Bird', 'Rabbit', 'Fish', 'Other'].map(s =>
                  <option key={s} value={s}>{s}</option>
                )}
              </select>
            </div>

            {hasFilters && (
              <Button variant="ghost" onClick={clearFilters} className="filter-clear">Clear All</Button>
            )}
          </aside>

          <div className="browse-main">
            <div className="browse-toolbar">
              <span className="text-sm text-muted">
                {pagination ? `${pagination.total} request${pagination.total !== 1 ? 's' : ''} found` : ''}
              </span>
              <select className="sort-select" value={sortBy}
                onChange={e => { setSortBy(e.target.value); setPage(1); }}>
                <option value="newest">Newest First</option>
                <option value="startDate">Start Date</option>
                <option value="urgency">Urgency</option>
              </select>
              <button className="filter-toggle" onClick={() => setFiltersOpen(true)}>Filters</button>
            </div>

            {loading ? (
              <div className="grid grid-3">
                {[1,2,3,4,5,6].map(i => <CardSkeleton key={i} />)}
              </div>
            ) : requests.length === 0 ? (
              <EmptyState
                title="No requests found"
                description={hasFilters ? 'Try adjusting your filters' : 'No one has posted a request yet'}
                actionLabel={user ? 'Post a Request' : undefined}
                onAction={user ? () => navigate('/requests/new') : undefined}
              />
            ) : (
              <div className="grid grid-3">
                {requests.map(req => (
                  <Card key={req._id} hover className="request-card" onClick={() => navigate(`/requests/${req._id}`)}>
                    <div className="req-card-top">
                      <Avatar name={req.posterId?.name} src={req.posterId?.profilePhoto} size="md" />
                      <div className="req-card-user">
                        <span className="req-card-name">{req.posterId?.name}</span>
                        <span className="text-xs text-muted">{req.city}</span>
                      </div>
                      <StatusBadge status={req.status} />
                    </div>
                    <div className="req-card-pet-info">
                      <span className="req-card-pet-icon">
                        {req.petId?.species === 'Dog' ? '🐕' : req.petId?.species === 'Cat' ? '🐱' : req.petId?.species === 'Bird' ? '🐦' : req.petId?.species === 'Rabbit' ? '🐰' : req.petId?.species === 'Fish' ? '🐠' : '🐾'}
                      </span>
                      <span className="req-card-pet-name">{req.petId?.name}</span>
                      <span className="text-xs text-muted">{req.petId?.species}{req.petId?.breed ? ` · ${req.petId.breed}` : ''}</span>
                    </div>
                    <div className="req-card-caretypes">
                      {req.careType?.map(ct => <CareTypeBadge key={ct} type={ct} />)}
                    </div>
                    <p className="req-card-desc">{req.description?.substring(0, 100)}...</p>
                    <div className="req-card-footer">
                      <span className="text-xs text-muted">{formatDate(req.startDate)} - {formatDate(req.endDate)}</span>
                      <span className="text-xs text-muted">{req.offerCount || 0} offers</span>
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {pagination && (
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                limit={12}
                onPageChange={setPage}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BrowseRequests;
