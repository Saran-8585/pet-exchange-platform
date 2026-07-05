import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { userService } from '../services/user.service';
import { petService } from '../services/pet.service';
import { reviewService } from '../services/review.service';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Avatar } from '../components/common/Avatar';
import { Badge } from '../components/common/Badge';
import { StarRating } from '../components/common/StarRating';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useForm } from '../hooks/useForm';
import { nameRule, phoneRule, bioRule } from '../utils/validators';
import { getTrustLevel } from '../utils/helpers';
import './Profile.css';

export const MyProfile = () => {
  const { user, setUser, logout } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const [pets, setPets] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { values, errors, touched, handleChange, handleBlur, validateAll, setSubmitting, submitting, reset } = useForm(
    { name: user?.name || '', phone: user?.phone || '', bio: user?.bio || '', city: user?.city || '', neighbourhood: user?.neighbourhood || '' },
    { name: nameRule, phone: { ...phoneRule, required: '' }, bio: bioRule }
  );

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileRes, petsRes, reviewsRes] = await Promise.all([
          userService.getMe(),
          petService.getMy(),
          reviewService.getUserReviews(user?._id, { limit: 5 })
        ]);
        setUser(profileRes.data.data);
        setPets(petsRes.data.data || []);
        setReviews(reviewsRes.data.data || []);
      } catch (e) { /* ignore */ }
    };
    fetchData();
  }, []);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoUploading(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const { data } = await userService.uploadPhoto(fd);
      setUser(prev => ({ ...prev, profilePhoto: data.data.profilePhoto }));
      success('Photo updated');
    } catch (err) {
      toastError(err.response?.data?.message || 'Upload failed');
    }
    setPhotoUploading(false);
  };

  const handleSave = async () => {
    if (!validateAll()) return;
    setSubmitting(true);
    try {
      const { data } = await userService.updateMe(values);
      setUser(data.data);
      success('Profile updated');
      setEditMode(false);
    } catch (err) {
      toastError(err.response?.data?.message || 'Update failed');
    }
    setSubmitting(false);
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await userService.deleteMe();
      await logout();
      navigate('/');
    } catch (err) {
      toastError('Failed to delete account');
    }
    setDeleting(false);
    setShowDelete(false);
  };

  const trustColor = `var(--color-trust-${getTrustLevel(user?.trustScore)})`;

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="profile-layout">
          <div className="profile-sidebar">
            <Card className="profile-card">
              <div className="profile-photo-section">
                <Avatar src={user?.profilePhoto} name={user?.name} size="xl" />
                <div className="photo-upload">
                  <label className="photo-upload-btn">
                    {photoUploading ? 'Uploading...' : 'Change Photo'}
                    <input type="file" accept="image/*" hidden onChange={handlePhotoUpload} disabled={photoUploading} />
                  </label>
                </div>
              </div>
              <h2 className="profile-name">{user?.name}</h2>
              <div className="profile-trust" style={{ color: trustColor }}>Trust Score: {user?.trustScore}</div>
              <div className="profile-badges">
                {user?.badges?.map(b => <Badge key={b} variant="primary">{b}</Badge>)}
              </div>
              <div className="profile-stats">
                <div><strong>{user?.totalExchanges || 0}</strong> Exchanges</div>
                <div><StarRating rating={user?.avgRating || 0} showValue /></div>
                <div><strong>{user?.totalReviews || 0}</strong> Reviews</div>
              </div>
            </Card>
          </div>

          <div className="profile-main">
            {editMode ? (
              <Card className="profile-section-card">
                <h3>Edit Profile</h3>
                <div className="profile-edit-form">
                  <Input label="Name" name="name" value={values.name} onChange={handleChange} onBlur={handleBlur}
                    error={errors.name} touched={touched.name} required />
                  <Input label="Phone" name="phone" value={values.phone} onChange={handleChange} onBlur={handleBlur}
                    error={errors.phone} touched={touched.phone} placeholder="9876543210" />
                  <Input label="Bio" name="bio" type="textarea" value={values.bio} onChange={handleChange}
                    onBlur={handleBlur} error={errors.bio} touched={touched.bio} showCharCount maxLength={300}
                    placeholder="Tell the community about yourself..." />
                  <Input label="City" name="city" value={values.city} onChange={handleChange} onBlur={handleBlur} />
                  <Input label="Neighbourhood" name="neighbourhood" value={values.neighbourhood} onChange={handleChange} onBlur={handleBlur} />
                  <div className="profile-edit-actions">
                    <Button variant="ghost" onClick={() => setEditMode(false)}>Cancel</Button>
                    <Button onClick={handleSave} loading={submitting}>Save Changes</Button>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="profile-section-card">
                <div className="section-header">
                  <h3>About</h3>
                  <Button size="sm" variant="outline" onClick={() => {
                    reset({ name: user?.name, phone: user?.phone || '', bio: user?.bio || '', city: user?.city || '', neighbourhood: user?.neighbourhood || '' });
                    setEditMode(true);
                  }}>Edit</Button>
                </div>
                {user?.bio && <p className="profile-bio">{user.bio}</p>}
                <div className="profile-details">
                  <div><strong>Email:</strong> {user?.email}</div>
                  <div><strong>Phone:</strong> {user?.phone || 'Not set'}</div>
                  <div><strong>Location:</strong> {user?.city}{user?.neighbourhood ? `, ${user.neighbourhood}` : ''}</div>
                  <div><strong>Member since:</strong> {new Date(user?.createdAt).toLocaleDateString()}</div>
                </div>
              </Card>
            )}

            <Card className="profile-section-card">
              <div className="section-header">
                <h3>My Pets ({pets.length})</h3>
                <Button size="sm" onClick={() => navigate('/pets')}>Manage Pets</Button>
              </div>
              {pets.length === 0 ? (
                <p className="text-muted text-sm">No pets added yet.</p>
              ) : (
                <div className="profile-pets">
                  {pets.filter(p => p.isActive).map(pet => (
                    <div key={pet._id} className="profile-pet-item">
                      <Avatar name={pet.name} size="sm" />
                      <div>
                        <strong className="text-sm">{pet.name}</strong>
                        <span className="text-xs text-muted">{pet.species} · {pet.age}y</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="profile-section-card">
              <div className="section-header">
                <h3>Recent Reviews</h3>
              </div>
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
            </Card>

            <div className="profile-danger">
              <Button variant="danger" onClick={() => setShowDelete(true)}>Delete Account</Button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDeleteAccount}
        title="Delete Account"
        message="Are you sure? Your profile will be anonymised and you will lose all data. This cannot be undone."
        confirmText="Delete Forever"
        loading={deleting}
      />
    </div>
  );
};

export default MyProfile;
