import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { StatusBadge } from '../components/common/Badge';
import { Pagination } from '../components/common/Pagination';
import { Spinner } from '../components/common/Spinner';
import { useToast } from '../hooks/useToast';
import { formatDate } from '../utils/helpers';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import api from '../services/api';

export const AdminRequests = () => {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/admin/requests', { params: { page, limit: 20 } });
      if (res.data.success) {
        setRequests(res.data.data || []);
        setPagination(res.data.pagination);
      }
    } catch (e) {}
    setLoading(false);
  }, [page]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  const handleRemove = async () => {
    if (!removeTarget) return;
    try {
      const res = await api.patch(`/api/admin/requests/${removeTarget._id}/remove`);
      if (res.data.success) {
        success('Request removed');
        fetchRequests();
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
                <th>Poster</th>
                <th>Pet</th>
                <th>Description</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map(r => (
                <tr key={r._id}>
                  <td className="text-sm">{r.posterId?.name}</td>
                  <td className="text-sm">{r.petId?.name} ({r.petId?.species})</td>
                  <td className="text-sm" style={{ maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.description}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="text-xs">{formatDate(r.createdAt)}</td>
                  <td>
                    <div className="admin-actions">
                      <Button size="sm" variant="ghost" onClick={() => navigate(`/requests/${r._id}`)}>View</Button>
                      {r.status !== 'Cancelled' && r.status !== 'Expired' && (
                        <Button size="sm" variant="danger" onClick={() => setRemoveTarget(r)}>Remove</Button>
                      )}
                    </div>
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
        title="Remove Request"
        message="Remove this request? The poster will be notified."
        confirmText="Remove"
      />
    </div>
  );
};

export default AdminRequests;
