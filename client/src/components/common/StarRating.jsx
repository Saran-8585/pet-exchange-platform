import { useState } from 'react';
import { cn } from '../../utils/helpers';
import './StarRating.css';

export const StarRating = ({ rating = 0, interactive = false, onChange, size = 'md', showValue = false }) => {
  const [hovered, setHovered] = useState(0);

  const handleClick = (value) => {
    if (interactive && onChange) onChange(value);
  };

  const displayRating = interactive && hovered ? hovered : rating;

  const stars = [1, 2, 3, 4, 5];

  return (
    <div className={cn('star-rating', `star-${size}`)}>
      <div className="stars">
        {stars.map((star) => (
          <button
            key={star}
            type="button"
            className={cn('star', star <= displayRating && 'star-filled', star <= hovered && 'star-hovered', interactive && 'star-interactive')}
            onClick={() => handleClick(star)}
            onMouseEnter={() => interactive && setHovered(star)}
            onMouseLeave={() => interactive && setHovered(0)}
            disabled={!interactive}
            aria-label={`${star} star${star !== 1 ? 's' : ''}`}
          >
            <svg width="100%" height="100%" viewBox="0 0 24 24" fill={star <= displayRating ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
          </button>
        ))}
      </div>
      {showValue && <span className="star-value">{displayRating}</span>}
    </div>
  );
};

export default StarRating;
