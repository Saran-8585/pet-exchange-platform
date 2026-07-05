import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { petService } from '../services/pet.service';
import { useToast } from '../hooks/useToast';
import { Input } from '../components/common/Input';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { useForm } from '../hooks/useForm';
import { SPECIES, SIZES, FRIENDLY_WITH } from '../utils/constants';
import { petNameRule } from '../utils/validators';
import './PetForm.css';

export const PetForm = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const [loading, setLoading] = useState(isEdit);
  const [photos, setPhotos] = useState([]);
  const [photoFiles, setPhotoFiles] = useState([]);

  const { values, errors, touched, handleChange, handleBlur, validateAll, setSubmitting, submitting, setValues, setFieldValue } = useForm(
    { name: '', species: 'Dog', breed: '', age: '', gender: 'Unknown', size: '', description: '', specialNeeds: '', vaccinated: false, friendlyWith: [] },
    { name: petNameRule }
  );

  useEffect(() => {
    if (isEdit) {
      petService.getById(id)
        .then(({ data }) => {
          const p = data.data;
          setValues({
            name: p.name, species: p.species, breed: p.breed || '', age: p.age ?? '',
            gender: p.gender, size: p.size || '', description: p.description || '',
            specialNeeds: p.specialNeeds || '', vaccinated: p.vaccinated ?? false,
            friendlyWith: p.friendlyWith || []
          });
          setPhotos(p.photos || []);
        })
        .catch(() => navigate('/pets'))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateAll()) return;
    setSubmitting(true);

    try {
      const data = {
        name: values.name, species: values.species, breed: values.breed || undefined,
        age: values.age ? parseInt(values.age) : undefined,
        gender: values.gender, size: values.size || undefined,
        description: values.description, specialNeeds: values.specialNeeds || undefined,
        vaccinated: values.vaccinated,
        friendlyWith: values.friendlyWith
      };

      if (isEdit) {
        await petService.update(id, data);
        success('Pet updated');
      } else {
        const res = await petService.create(data);
        // Upload photos if any
        if (photoFiles.length > 0) {
          const fd = new FormData();
          photoFiles.forEach(f => fd.append('photos', f));
          await petService.uploadPhotos(res.data.data._id, fd);
        }
        success('Pet added');
      }
      navigate('/pets');
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to save pet');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePhotoChange = (e) => {
    const files = Array.from(e.target.files || []);
    setPhotoFiles(prev => [...prev, ...files].slice(0, 4));
  };

  const toggleFriendly = (val) => {
    const current = values.friendlyWith || [];
    setFieldValue('friendlyWith',
      current.includes(val) ? current.filter(v => v !== val) : [...current, val]
    );
  };

  if (loading) return <div className="page-wrapper container"><p>Loading...</p></div>;

  return (
    <div className="page-wrapper">
      <div className="container">
        <h1 className="page-title">{isEdit ? 'Edit Pet' : 'Add a Pet'}</h1>
        <div className="petform-wrap">
          <Card className="petform-card">
            <form onSubmit={handleSubmit} className="petform">
              <div className="form-row">
                <Input label="Name *" name="name" value={values.name} onChange={handleChange}
                  onBlur={handleBlur} error={errors.name} touched={touched.name} required />

                <div className="input-group">
                  <label className="input-label">Species *</label>
                  <select name="species" value={values.species} onChange={handleChange} className="input-field">
                    {SPECIES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-row">
                <Input label="Breed" name="breed" value={values.breed} onChange={handleChange} placeholder="e.g. Golden Retriever" />
                <Input label="Age (years)" name="age" type="number" value={values.age} onChange={handleChange}
                  min={0} max={30} />
              </div>

              <div className="form-row">
                <div className="input-group">
                  <label className="input-label">Gender</label>
                  <select name="gender" value={values.gender} onChange={handleChange} className="input-field">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Unknown">Unknown</option>
                  </select>
                </div>

                {['Dog', 'Cat'].includes(values.species) && (
                  <div className="input-group">
                    <label className="input-label">Size</label>
                    <select name="size" value={values.size} onChange={handleChange} className="input-field">
                      <option value="">Select size</option>
                      {SIZES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea name="description" value={values.description} onChange={handleChange}
                  className="input-field input-textarea" maxLength={500} rows={3} placeholder="Tell others about your pet's personality..." />
                <span className="input-charcount">{(values.description || '').length}/500</span>
              </div>

              <div className="form-group">
                <label className="form-label">Special Needs</label>
                <textarea name="specialNeeds" value={values.specialNeeds} onChange={handleChange}
                  className="input-field input-textarea" rows={2} placeholder="Medication, diet, behavioral needs..." />
              </div>

              <div className="form-row">
                <label className="checkbox-label">
                  <input type="checkbox" name="vaccinated" checked={values.vaccinated}
                    onChange={e => setFieldValue('vaccinated', e.target.checked)} />
                  Vaccinated
                </label>
              </div>

              <div className="form-group">
                <label className="form-label">Friendly with</label>
                <div className="chip-group">
                  {FRIENDLY_WITH.map(f => (
                    <button key={f} type="button"
                      className={`chip ${(values.friendlyWith || []).includes(f) ? 'chip-active' : ''}`}
                      onClick={() => toggleFriendly(f)}>{f}</button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Photos (max 4)</label>
                <input type="file" accept="image/*" multiple onChange={handlePhotoChange} className="petform-photo-input" />
                {photoFiles.length > 0 && (
                  <div className="petform-photo-previews">
                    {photoFiles.map((f, i) => (
                      <div key={i} className="petform-photo-preview">
                        <img src={URL.createObjectURL(f)} alt="" />
                      </div>
                    ))}
                  </div>
                )}
                {photos.length > 0 && (
                  <p className="text-xs text-muted mt-sm">{photos.length} existing photos</p>
                )}
              </div>

              <div className="petform-actions">
                <Button variant="ghost" onClick={() => navigate('/pets')} type="button">Cancel</Button>
                <Button type="submit" loading={submitting}>{isEdit ? 'Update Pet' : 'Add Pet'}</Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default PetForm;
