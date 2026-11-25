import React from 'react';
import { Trash2, MapPin, Clock, Info } from 'lucide-react';
import {
  AvatarPreference,
  Language,
  UserSelectedMapLocation,
} from '../../types';
import { StandingUserAvatar } from './AvatarIllustrations';

const AVATAR_LABELS: Record<AvatarPreference, { en: string; hi: string }> = {
  neutral: { en: 'Neutral Avatar', hi: 'तटस्थ अवतार' },
  male: { en: 'Male Avatar', hi: 'पुरुष अवतार' },
  female: { en: 'Female Avatar', hi: 'महिला अवतार' },
};

interface StandingUserAvatarPinProps {
  avatarPreference: AvatarPreference;
  displayName: string;
  language: Language;
  onClick: () => void;
}

/**
 * Full-body standing human SVG marker content rendered inside an AdvancedMarkerElement portal.
 */
export const StandingUserAvatarPin: React.FC<StandingUserAvatarPinProps> = ({
  avatarPreference,
  displayName,
  language,
  onClick,
}) => {
  const isHi = language === 'hi';
  const resolvedName = displayName.trim() || (isHi ? 'अतिथि उपयोगकर्ता' : 'Guest User');

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={`${resolvedName} — ${isHi ? 'उपयोगकर्ता-चयनित स्थान' : 'User-Selected Location'}`}
      className="relative flex flex-col items-center cursor-pointer group select-none -translate-y-1 focus:outline-none"
    >
      <span className="mb-0.5 px-2 py-0.5 rounded-full bg-[#164E48] text-white text-[10px] font-bold shadow-md border border-white/80 whitespace-nowrap max-w-[130px] truncate">
        {resolvedName}
      </span>

      <div className="relative flex flex-col items-center transition-transform duration-150 group-hover:scale-105">
        <StandingUserAvatar preference={avatarPreference} size={58} />
        <span
          className="w-4 h-1.5 rounded-full bg-[#B8E36A] border border-[#164E48] -mt-2 shadow-sm"
          aria-hidden="true"
        />
      </div>
    </button>
  );
};

interface UserLocationInfoCardProps {
  location: UserSelectedMapLocation;
  avatarPreference: AvatarPreference;
  displayName: string;
  language: Language;
  onRemove: () => void;
}

/**
 * Structured InfoWindow content for the user-selected standing avatar marker.
 */
export const UserLocationInfoCard: React.FC<UserLocationInfoCardProps> = ({
  location,
  avatarPreference,
  displayName,
  language,
  onRemove,
}) => {
  const isHi = language === 'hi';
  const resolvedName = displayName.trim() || (isHi ? 'अतिथि उपयोगकर्ता' : 'Guest User');
  const avatarLabel = isHi
    ? AVATAR_LABELS[avatarPreference].hi
    : AVATAR_LABELS[avatarPreference].en;

  return (
    <div className="p-1.5 text-[#172321] space-y-2.5 font-sans max-w-[270px]">
      <div className="flex items-center gap-2.5 border-b border-[#E3EAE5] pb-2">
        <div className="w-10 h-12 rounded-xl bg-[#F0F4F0] border border-[#E3EAE5] flex items-center justify-center shrink-0">
          <StandingUserAvatar preference={avatarPreference} size={42} />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-extrabold text-[#172321] truncate">
            {resolvedName}
          </div>
          <div className="text-[11px] font-semibold text-[#164E48]">
            {avatarLabel}
          </div>
          <span className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[10px] font-semibold">
            <Info className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
            {isHi ? 'उपयोगकर्ता-चयनित पिन' : 'User-Selected Pin'}
          </span>
        </div>
      </div>

      <div className="space-y-1.5 text-[11px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#64736F] flex items-center gap-1">
            <MapPin className="w-3 h-3 text-[#247C70]" aria-hidden="true" />
            {isHi ? 'निर्देशांक' : 'Coordinates'}
          </span>
          <span className="font-mono font-semibold text-[#172321] tabular-nums">
            {location.latitude.toFixed(5)}°N, {location.longitude.toFixed(5)}°E
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#64736F] flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#247C70]" aria-hidden="true" />
            {isHi ? 'चयन समय' : 'Selected'}
          </span>
          <span className="font-mono text-[#172321] tabular-nums">
            {new Date(location.selectedAt).toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
            })}
          </span>
        </div>
      </div>

      <p className="text-[10px] text-[#64736F] leading-snug bg-[#F7F9F6] border border-[#E3EAE5] rounded-lg p-2">
        {isHi
          ? 'यह सत्यापित पता नहीं है। मार्कर बदलने के लिए मानचित्र पर किसी भी अन्य स्थान पर क्लिक करें।'
          : 'User-selected point (not an officially verified address). Click anywhere else on the map to move your marker.'}
      </p>

      <button
        type="button"
        onClick={onRemove}
        className="w-full py-1.5 px-3 rounded-lg bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] text-xs font-bold transition flex items-center justify-center gap-1.5"
      >
        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{isHi ? 'मार्कर हटाएं' : 'Remove Marker'}</span>
      </button>
    </div>
  );
};
