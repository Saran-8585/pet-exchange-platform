import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { petService } from '../services/pet.service';
import { requestService } from '../services/request.service';
import { useSessionStorage } from '../hooks/useLocalStorage';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Card } from '../components/common/Card';
import { Avatar } from '../components/common/Avatar';
import { StepIndicator } from '../components/common/StepIndicator';
import { EmptyState } from '../components/common/EmptyState';
import { CARE_TYPES, URGENCY, EXCHANGE_TYPES } from '../utils/constants';
import './PostRequest.css';

const STEPS = ['Select Pet', 'Care Details', 'Exchange Offer'];

export const PostRequest = () => {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [pets, setPets] = useState([]);
  const [petsLoading, setPetsLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);

  const [draft, setDraft] = useSessionStorage('requestDraft', {});

  const [selectedPetId, setSelectedPetId] = useState(draft.petId || '');
  const [careType, setCareType] = useState(draft.careType || []);
  const [startDate, setStartDate] = useState(draft.startDate || '');
  const [endDate, setEndDate] = useState(draft.endDate || '');
  const [startTime, setStartTime] = useState(draft.startTime || '');
  const [description, setDescription] = useState(draft.description || '');
  const [urgency, setUrgency] = useState(draft.urgency || 'Normal');
  const [exchangeType, setExchangeType] = useState(draft.exchangeType || 'Favor');
  const [whatIOffer, setWhatIOffer] = useState(draft.whatIOffer || '');
  const [city, setCity] = useState(draft.city || user?.city || '');
  const [neighbourhood, setNeighbourhood] = useState(draft.neighbourhood || user?.neighbourhood || '');

  const [errors, setErrors] = useState({});

  useEffect(() => {
    const loadPets = async () => {
      try {
        const { data } = await petService.getMy();
        setPets(data.data || []);
      } catch (e) { /* ignore */ }
      setPetsLoading(false);
    };
    loadPets();
  }, []);

  const saveDraft = () => {
    setDraft({ petId: selectedPetId, careType, startDate, endDate, startTime, description, urgency, exchangeType, whatIOffer, city, neighbourhood });
  };

  useEffect(() => { saveDraft(); }, [selectedPetId, careType, startDate, endDate, startTime, description, urgency, exchangeType, whatIOffer, city, neighbourhood]);

  const validateStep0 = () => {
    if (!selectedPetId) { setErrors({ pet: 'Please select a pet' }); return false; }
    setErrors({}); return true;
  };

  const validateStep1 = () => {
    const errs = {};
    if (careType.length === 0) errs.careType = 'Select at least one care type';
    if (!startDate) errs.startDate = 'Start date is required';
    if (!endDate) errs.endDate = 'End date is required';
    if (startDate && endDate && new Date(endDate) < new Date(startDate)) errs.endDate = 'End date must be on or after start date';
    if (description.length < 20) errs.description = 'Description must be at least 20 characters';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep2 = () => {
    const errs = {};
    if (whatIOffer.length < 10) errs.whatIOffer = 'Must be at least 10 characters';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (step === 0 && validateStep0()) setStep(1);
    else if (step === 1 && validateStep1()) setStep(2);
  };

  const handlePrev = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleSubmit = async () => {
    if (!validateStep2()) return;
    setSubmitLoading(true);

    try {
      const payload = {
        petId: selectedPetId,
        careType,
        startDate,
        endDate,
        startTime: startTime || undefined,
        description,
        urgency,
        exchangeType,
        whatIOffer,
        city,
        neighbourhood
      };

      await requestService.create(payload);
      setDraft({});
      success('Care request posted successfully!');
      navigate('/my/requests');
    } catch (err) {
      toastError(err.response?.data?.message || 'Failed to post request');
    } finally {
      setSubmitLoading(false);
    }
  };

  const toggleCareType = (type) => {
    setCareType(prev => prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]);
  };

  if (petsLoading) return <div className="page-wrapper container"><p>Loading...</p></div>;

  if (pets.length === 0) {
    return (
      <div className="page-wrapper">
        <div className="container">
          <EmptyState
            title="No Pets Yet"
            description="You need to add a pet before posting a care request."
            actionLabel="Add a Pet"
            onAction={() => navigate('/pets/new')}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="container">
        <h1 className="page-title">Post a Care Request</h1>
        <StepIndicator steps={STEPS} currentStep={step} />

        <div className="post-request-form">
          {step === 0 && (
            <div className="step-content">
              <h3>Select your pet</h3>
              <div className="pet-select-grid">
                {pets.filter(p => p.isActive).map(pet => (
                  <Card key={pet._id} hover className={`pet-select-card ${selectedPetId === pet._id ? 'pet-selected' : ''}`}
                    onClick={() => { setSelectedPetId(pet._id); setErrors({}); }}>
                    <Avatar name={pet.name} size="xl" />
                    <strong>{pet.name}</strong>
                    <span className="text-xs text-muted">{pet.species} · {pet.age}y</span>
                    {pet.breed && <span className="text-xs text-muted">{pet.breed}</span>}
                  </Card>
                ))}
              </div>
              {errors.pet && <span className="input-error-text">{errors.pet}</span>}
            </div>
          )}

          {step === 1 && (
            <div className="step-content">
              <h3>Care Details</h3>

              <div className="form-group">
                <label className="form-label">Care Type *</label>
                <div className="caretype-select">
                  {CARE_TYPES.map(ct => (
                    <button key={ct} className={`chip ${careType.includes(ct) ? 'chip-active' : ''}`}
                      onClick={() => toggleCareType(ct)} type="button">
                      {ct}
                    </button>
                  ))}
                </div>
                {errors.careType && <span className="input-error-text">{errors.careType}</span>}
              </div>

              <div className="form-row">
                <Input label="Start Date *" name="startDate" type="date" value={startDate}
                  onChange={e => setStartDate(e.target.value)} error={errors.startDate} touched={true} required />
                <Input label="End Date *" name="endDate" type="date" value={endDate}
                  onChange={e => setEndDate(e.target.value)} error={errors.endDate} touched={true} required />
              </div>

              <Input label="Start Time (optional)" name="startTime" type="time" value={startTime}
                onChange={e => setStartTime(e.target.value)} />

              <div className="form-group">
                <label className="form-label">Description *</label>
                <textarea className="post-textarea" placeholder="Describe what care your pet needs, any special instructions, routines, etc."
                  value={description} onChange={e => setDescription(e.target.value)} maxLength={1000} rows={4} />
                <div className="char-counter">{description.length}/1000</div>
                {errors.description && <span className="input-error-text">{errors.description}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Urgency</label>
                <div className="urgency-select">
                  {URGENCY.map(u => (
                    <button key={u} className={`chip ${urgency === u ? 'chip-active' : ''}`}
                      onClick={() => setUrgency(u)} type="button">{u}</button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="step-content">
              <h3>What do you offer in return?</h3>
              <p className="text-sm text-muted mb-md">PetExchange is a favor-based platform. Tell others what you can offer.</p>

              <div className="form-group">
                <label className="form-label">Exchange Type *</label>
                <div className="exchange-select">
                  {EXCHANGE_TYPES.map(et => (
                    <button key={et} className={`chip ${exchangeType === et ? 'chip-active' : ''}`}
                      onClick={() => setExchangeType(et)} type="button">{et}</button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">What I Offer *</label>
                <textarea className="post-textarea" placeholder="e.g., I can bake treats, help with gardening, offer pet sitting in return, teach basic training..."
                  value={whatIOffer} onChange={e => setWhatIOffer(e.target.value)} maxLength={300} rows={3} />
                <div className="char-counter">{whatIOffer.length}/300</div>
                {errors.whatIOffer && <span className="input-error-text">{errors.whatIOffer}</span>}
              </div>

              <div className="form-row">
                <Input label="City" name="city" value={city} onChange={e => setCity(e.target.value)} />
                <Input label="Neighbourhood" name="neighbourhood" value={neighbourhood} onChange={e => setNeighbourhood(e.target.value)} />
              </div>

              <Card className="review-card">
                <h4>Review Your Request</h4>
                <div className="review-details">
                  <p><strong>Pet:</strong> {pets.find(p => p._id === selectedPetId)?.name}</p>
                  <p><strong>Care:</strong> {careType.join(', ')}</p>
                  <p><strong>Dates:</strong> {startDate} to {endDate}</p>
                  <p><strong>Description:</strong> {description.substring(0, 100)}...</p>
                  <p><strong>Offering:</strong> {whatIOffer}</p>
                </div>
              </Card>
            </div>
          )}

          <div className="step-actions">
            {step > 0 && <Button variant="outline" onClick={handlePrev}>Back</Button>}
            <div className="ml-auto" />
            {step < 2 ? (
              <Button onClick={handleNext}>Next</Button>
            ) : (
              <Button onClick={handleSubmit} loading={submitLoading}>Post Request</Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PostRequest;
