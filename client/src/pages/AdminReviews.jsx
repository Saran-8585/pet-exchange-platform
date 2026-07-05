import { useState, useEffect, useCallback } from 'react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { StarRating } from '../components/common/StarRating';
import { Pagination } from '../components/common/Pagination';
import { Spinner } from '../components/common/Spinner';
import { useToast } from '../hooks/useToast';
import { formatDate } from '../utils/helpers';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import api from '../services/api';

export const AdminReviews = () => {
  const { success, error: toastError } = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/reviews', { params: { page, limit: 20 } });
      if (res.data.success) {
        setReviews(res.data.data || []);
        setPagination(res.data.pagination);
      }
    } catch (e) {}
    setLoading(false);
  }, [page]);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  const handleRemove = async () => {
    if (!removeTarget) return;
    try {
      const res = await api.patch(`/api/admin/reviews/${removeTarget._id}/remove`);
      if (res.data.success) {
        success('Review removed');
        fetchReviews();
      } else toastError(res.data.message);
    } catch (e) { toastError('Failed'); }
    setRemoveTarget(null);
  };

  return (
    <div>
      {loading ? <Spinner /> : (
        <Card className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Reviewer</th>
                <th>Reviewee</th>
                <th>Rating</th>
                <th>Comment</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map(r => (
                <tr key={r._id} className={r.isRemoved ? 'admin-row-removed' : ''}>
                  <td className="text-sm">{r.reviewerId?.name}</td>
                  <td className="text-sm">{r.revieweeId?.name}</td>
                  <td><StarRating rating={r.rating} size="sm" /></td>
                  <td className="text-sm" style={{ maxWidth: '250px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.comment}</td>
                  <td className="text-xs">{formatDate(r.createdAt)}</td>
                  <td>
                    {!r.isRemoved && (
                      <Button size="sm" variant="danger" onClick={() => setRemoveTarget(r)}>Remove</Button>
                    )}
                    {r.isRemoved && <span className="text-xs text-muted">Removed</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {pagination && <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} limit={20} onPageChange={setPage} />}

      <ConfirmDialog
        isOpen={!!removeTarget}
        onClose={() => setRemoveTarget(null)}
        onConfirm={handleRemove}
        title="Remove Review"
        message="Remove this review? It will no longer count toward the user's rating."
        confirmText="Remove"
      />
    </div>
  );
};

export default AdminReviews;
