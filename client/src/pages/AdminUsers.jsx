import { useState, useEffect, useCallback } from 'react';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { Pagination } from '../components/common/Pagination';
import { Spinner } from '../components/common/Spinner';
import { useToast } from '../hooks/useToast';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import api from '../services/api';
import './Admin.css';

export const AdminUsers = () => {
  const { success, error: toastError } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [actionUser, setActionUser] = useState(null);
  const [actionType, setActionType] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (search) params.search = search;
      const res = await api.get('/api/admin/users', { params });
      if (res.data.success) {
        setUsers(res.data.data || []);
        setPagination(res.data.pagination);
      }
    } catch (e) { /* ignore */ }
    setLoading(false);
  }, [page, search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleAction = async () => {
    if (!actionUser) return;
    setActionLoading(true);
    try {
      const endpoint = actionType === 'suspend' ? 'suspend' :
        actionType === 'unsuspend' ? 'unsuspend' :
        actionType === 'verify' ? 'verify-neighbor' : '';
      const body = actionType === 'suspend' ? { reason: 'Violation of community guidelines' } : undefined;
      const res = await api.patch(`/api/admin/users/${actionUser._id}/${endpoint}`, body);
      if (res.data.success) {
        success(res.data.message);
        fetchUsers();
      } else {
        toastError(res.data.message);
      }
    } catch (e) {
      toastError('Action failed');
    }
    setActionLoading(false);
    setActionUser(null);
    setActionType('');
  };

  return (
    <div>
      <div className="admin-toolbar">
        <input className="admin-search" placeholder="Search by name or email..." value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }} />
      </div>

      {loading ? <Spinner /> : (
        <Card className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Trust</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id}>
                  <td><div className="admin-user-cell"><Avatar name={u.name} size="sm" />{u.name}</div></td>
                  <td className="text-sm">{u.email}</td>
                  <td><Badge variant={u.role === 'admin' ? 'info' : 'default'}>{u.role}</Badge></td>
                  <td>
                    {u.isSuspended ? <Badge variant="danger">Suspended</Badge> :
                     !u.isEmailVerified ? <Badge variant="warning">Unverified</Badge> :
                     u.isNeighborVerified ? <Badge variant="success">Verified</Badge> : <Badge>Active</Badge>}
                  </td>
                  <td className="text-sm">{u.trustScore}</td>
                  <td>
                    <div className="admin-actions">
                      {!u.isSuspended && u.role !== 'admin' && (
                        <Button size="sm" variant="danger" onClick={() => { setActionUser(u); setActionType('suspend'); }}>Suspend</Button>
                      )}
                      {u.isSuspended && (
                        <Button size="sm" variant="success" onClick={() => { setActionUser(u); setActionType('unsuspend'); }}>Unsuspend</Button>
                      )}
                      {!u.isNeighborVerified && u.role !== 'admin' && (
                        <Button size="sm" variant="outline" onClick={() => { setActionUser(u); setActionType('verify'); }}>Verify</Button>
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
        isOpen={!!actionUser}
        onClose={() => { setActionUser(null); setActionType(''); }}
        onConfirm={handleAction}
        title={actionType === 'suspend' ? 'Suspend User' : actionType === 'unsuspend' ? 'Unsuspend User' : 'Verify as Neighbor'}
        message={actionType === 'suspend' ? `Suspend ${actionUser?.name}? They will be unable to login until unsuspended.` :
          actionType === 'unsuspend' ? `Unsuspend ${actionUser?.name}?` :
          `Mark ${actionUser?.name} as verified neighbor?`}
        variant={actionType === 'suspend' ? 'danger' : 'primary'}
        confirmText={actionType === 'suspend' ? 'Suspend' : actionType === 'unsuspend' ? 'Unsuspend' : 'Verify'}
        loading={actionLoading}
      />
    </div>
  );
};

export default AdminUsers;
