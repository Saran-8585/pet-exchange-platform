import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { userService } from '../services/user.service';
import { Card } from '../components/common/Card';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { StarRating } from '../components/common/StarRating';
import { Button } from '../components/common/Button';
import { Spinner } from '../components/common/Spinner';
import { Pagination } from '../components/common/Pagination';
import { getTrustLevel, formatDate } from '../utils/helpers';
import './Profile.css';

export const PublicProfile = () => {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [pets, setPets] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [profileRes, petsRes, reviewsRes] = await Promise.all([
          userService.getPublicProfile(id),
          userService.getUserPets(id),
          userService.getUserReviews(id, { page, limit: 10 })
        ]);
        setProfile(profileRes.data.data);
        setPets(petsRes.data.data || []);
        setReviews(reviewsRes.data.data || []);
        setPagination(reviewsRes.data.pagination);
      } catch (e) { setProfile(null); }
      setLoading(false);
    };
    fetchData();
  }, [id, page]);

  if (loading) return <div className="page-wrapper container"><Spinner size="lg" /></div>;
  if (!profile) return <div className="page-wrapper container"><p className="text-center text-muted">User not found</p></div>;

  const trustColor = `var(--color-trust-${getTrustLevel(profile.trustScore)})`;

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="profile-layout">
          <div className="profile-sidebar">
            <Card className="profile-card">
              <Avatar src={profile.profilePhoto} name={profile.name} size="xl" />
              <h2 className="profile-name">{profile.name}</h2>
              <div className="profile-trust" style={{ color: trustColor }}>Trust Score: {profile.trustScore}</div>
              <div className="profile-badges">
                {profile.badges?.map(b => <Badge key={b} variant="primary">{b}</Badge>)}
              </div>
              <div className="profile-stats">
                <div><strong>{profile.totalExchanges || 0}</strong> Exchanges</div>
                <div><StarRating rating={profile.avgRating || 0} showValue /></div>
                <div><strong>{profile.totalReviews || 0}</strong> Reviews</div>
              </div>
              {profile.city && <p className="text-sm text-muted mt-md">📍 {profile.city}{profile.neighbourhood ? `, ${profile.neighbourhood}` : ''}</p>}
              <p className="text-xs text-muted mt-sm">Member since {formatDate(profile.memberSince)}</p>
            </Card>
          </div>

          <div className="profile-main">
            {profile.bio && (
              <Card className="profile-section-card">
                <h3>About</h3>
                <p className="profile-bio">{profile.bio}</p>
              </Card>
            )}

            <Card className="profile-section-card">
              <h3>Pets ({pets.length})</h3>
              {pets.length === 0 ? (
                <p className="text-muted text-sm">No pets listed.</p>
              ) : (
                <div className="profile-pets">
                  {pets.map(pet => (
                    <div key={pet._id} className="profile-pet-item">
                      <Avatar name={pet.name} size="sm" />
                      <div>
                        <strong className="text-sm">{pet.name}</strong>
                        <span className="text-xs text-muted">{pet.species} · {pet.age}y{pet.breed ? ` · ${pet.breed}` : ''}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="profile-section-card">
              <h3>Reviews ({pagination?.total || 0})</h3>
              {reviews.length === 0 ? (
                <p className="text-muted text-sm">No reviews yet.</p>
              ) : (
                reviews.map(r => (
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
                ))
              )}
              {pagination && (
                <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} limit={10} onPageChange={setPage} />
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicProfile;
