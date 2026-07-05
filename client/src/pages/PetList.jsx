import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { petService } from '../services/pet.service';
import { useToast } from '../hooks/useToast';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { EmptyState } from '../components/common/EmptyState';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Spinner } from '../components/common/Spinner';
import './PetList.css';

export const PetList = () => {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    petService.getMy()
      .then(({ data }) => setPets(data.data || []))
      .catch(() => setPets([]))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await petService.delete(deleteTarget);
      setPets(prev => prev.filter(p => p._id !== deleteTarget));
      success('Pet removed');
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to remove pet');
    }
    setDeleteTarget(null);
  };

  if (loading) return <div className="page-wrapper container"><Spinner size="lg" /></div>;

  const activePets = pets.filter(p => p.isActive);

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="petlist-header">
          <h1 className="page-title">My Pets</h1>
          <Link to="/pets/new"><Button disabled={activePets.length >= 5}>Add Pet ({activePets.length}/5)</Button></Link>
        </div>

        {pets.length === 0 ? (
          <EmptyState title="No pets yet" description="Add your first pet to start posting care requests"
            actionLabel="Add Pet" onAction={() => navigate('/pets/new')} />
        ) : (
          <div className="grid grid-3">
            {pets.map(pet => (
              <Card key={pet._id} className="petlist-card">
                <div className="petlist-photo">
                  {pet.photos?.[0] ? (
                    <img src={pet.photos[0]} alt={pet.name} className="petlist-img" />
                  ) : (
                    <div className="petlist-img-placeholder">
                      <Avatar name={pet.name} size="xl" />
                    </div>
                  )}
                </div>
                <div className="petlist-info">
                  <h3>{pet.name}</h3>
                  <div className="petlist-details">
                    <span className="text-sm">{pet.species}</span>
                    {pet.breed && <span className="text-sm">· {pet.breed}</span>}
                    <span className="text-sm">· {pet.age}y</span>
                  </div>
                  <div className="petlist-meta">
                    <Badge variant={pet.vaccinated ? 'success' : 'warning'}>{pet.vaccinated ? 'Vaccinated' : 'Unvaccinated'}</Badge>
                    {!pet.isActive && <Badge variant="danger">Inactive</Badge>}
                  </div>
                </div>
                <div className="petlist-actions">
                  <Button size="sm" variant="outline" onClick={() => navigate(`/pets/${pet._id}/edit`)}>Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => setDeleteTarget(pet._id)}>Remove</Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Remove Pet"
        message="Are you sure? This will also cancel any open requests linked to this pet."
        confirmText="Remove"
      />
    </div>
  );
};

export default PetList;
