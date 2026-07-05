import { cn, getInitials, getAvatarColor } from '../../utils/helpers';
import './Avatar.css';

export const Avatar = ({ src, name, size = 'md', className }) => {
  const initials = getInitials(name);
  const bgColor = getAvatarColor(name);

  if (src) {
    return (
      <div className={cn('avatar', `avatar-${size}`, className)}>
        <img src={src} alt={name || 'Avatar'} className="avatar-img" />
      </div>
    );
  }

  return (
    <div
      className={cn('avatar', `avatar-${size}`, 'avatar-fallback', className)}
      style={{ backgroundColor: bgColor }}
      aria-label={name || 'Avatar'}
    >
      <span className="avatar-initials">{initials}</span>
    </div>
  );
};

export default Avatar;
