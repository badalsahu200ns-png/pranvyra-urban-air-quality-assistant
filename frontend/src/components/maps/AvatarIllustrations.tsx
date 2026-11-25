import React from 'react';
import { AvatarPreference } from '../../types';

interface StandingUserAvatarProps {
  preference: AvatarPreference;
  size?: number;
  className?: string;
}

/**
 * Original, clean, modern full-body standing vector avatars for PRANVYRA Google Maps.
 * Represents the user's explicit avatar choice (Neutral default, Male, or Female).
 * Never inferred from user name.
 */
export const StandingUserAvatar: React.FC<StandingUserAvatarProps> = ({
  preference,
  size = 56,
  className = '',
}) => {
  const width = Math.round((size * 48) / 76);

  if (preference === 'male') {
    return (
      <svg
        width={width}
        height={size}
        viewBox="0 0 48 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        {/* Ground anchor shadow */}
        <ellipse cx="24" cy="71" rx="12" ry="3.2" fill="#103B36" fillOpacity="0.28" />
        {/* Crisp white outer silhouette halo for map legibility */}
        <g stroke="#FFFFFF" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          <circle cx="24" cy="14" r="6.8" fill="#FFFFFF" />
          <path d="M15 26C15 22.8 18.4 21.5 24 21.5C29.6 21.5 33 22.8 33 26L34.5 41.5H30.5L29.5 67.5H25.2L24 47.5L22.8 67.5H18.5L17.5 41.5H13.5L15 26Z" fill="#FFFFFF" />
        </g>

        {/* Shoes */}
        <rect x="17.8" y="65.2" width="5.2" height="3.4" rx="1.6" fill="#0F172A" />
        <rect x="25" y="65.2" width="5.2" height="3.4" rx="1.6" fill="#0F172A" />

        {/* Trousers */}
        <path
          d="M17.6 42.5H30.4L29.5 66H25.3L24 47.2L22.7 66H18.5L17.6 42.5Z"
          fill="#1E293B"
        />

        {/* Arms */}
        <path
          d="M15.6 25.5L13.6 41.5C13.4 42.7 14.3 43.7 15.5 43.7C16.5 43.7 17.3 42.9 17.5 41.9L18.4 31"
          fill="#164E48"
        />
        <path
          d="M32.4 25.5L34.4 41.5C34.6 42.7 33.7 43.7 32.5 43.7C31.5 43.7 30.7 42.9 30.5 41.9L29.6 31"
          fill="#164E48"
        />
        {/* Hands */}
        <circle cx="15.3" cy="43.5" r="1.9" fill="#E5B994" />
        <circle cx="32.7" cy="43.5" r="1.9" fill="#E5B994" />

        {/* Shirt torso */}
        <path
          d="M16.2 25.2C16.2 23 19.2 21.8 24 21.8C28.8 21.8 31.8 23 31.8 25.2L30.8 43H17.2L16.2 25.2Z"
          fill="#164E48"
        />
        {/* Collar & PRANVYRA lime accent */}
        <path d="M21 22L24 26.2L27 22H21Z" fill="#B8E36A" />
        <rect x="26.2" y="28.5" width="3.2" height="2" rx="0.8" fill="#B8E36A" />

        {/* Neck & Head */}
        <rect x="22" y="19" width="4" height="3.2" rx="1.2" fill="#E5B994" />
        <circle cx="24" cy="14" r="6.3" fill="#E5B994" />
        {/* Short modern hair */}
        <path
          d="M17.8 13.2C17.8 9.2 20.5 7 24.2 7C27.9 7 30.3 9.2 30.2 13.2C28.8 11.4 26.6 10.6 24 10.6C21.4 10.6 19.2 11.4 17.8 13.2Z"
          fill="#1E293B"
        />
        {/* Subtle friendly eyes */}
        <circle cx="22" cy="14.2" r="0.8" fill="#172321" />
        <circle cx="26" cy="14.2" r="0.8" fill="#172321" />
      </svg>
    );
  }

  if (preference === 'female') {
    return (
      <svg
        width={width}
        height={size}
        viewBox="0 0 48 76"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        {/* Ground anchor shadow */}
        <ellipse cx="24" cy="71" rx="12" ry="3.2" fill="#103B36" fillOpacity="0.28" />
        {/* White silhouette halo */}
        <g stroke="#FFFFFF" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M16.5 14C16.5 9.6 19.8 6.8 24 6.8C28.2 6.8 31.5 9.6 31.5 14V21.5H16.5V14Z" fill="#FFFFFF" />
          <path d="M15.8 25.5C15.8 22.8 19 21.6 24 21.6C29 21.6 32.2 22.8 32.2 25.5L34.2 42H31.2L32.2 49.5H29.4L28.8 67.5H25L24 50.5L23 67.5H19.2L18.6 49.5H15.8L16.8 42H13.8L15.8 25.5Z" fill="#FFFFFF" />
        </g>

        {/* Back hair silhouette */}
        <path
          d="M16.8 13.5C16.8 9.2 19.8 6.8 24 6.8C28.2 6.8 31.2 9.2 31.2 13.5V22.5C31.2 23.6 30.3 24.2 29.2 24.2H18.8C17.7 24.2 16.8 23.6 16.8 22.5V13.5Z"
          fill="#1E293B"
        />

        {/* Footwear */}
        <rect x="18.6" y="65.2" width="4.8" height="3.3" rx="1.6" fill="#0F172A" />
        <rect x="24.6" y="65.2" width="4.8" height="3.3" rx="1.6" fill="#0F172A" />

        {/* Trousers / Leggings */}
        <path
          d="M18.6 48.5H29.4L28.6 66H24.9L24 51L23.1 66H19.4L18.6 48.5Z"
          fill="#164E48"
        />

        {/* Arms */}
        <path
          d="M16.2 25.5L13.9 41.2C13.7 42.3 14.5 43.3 15.6 43.3C16.6 43.3 17.4 42.6 17.6 41.6L18.8 31.5"
          fill="#247C70"
        />
        <path
          d="M31.8 25.5L34.1 41.2C34.3 42.3 33.5 43.3 32.4 43.3C31.4 43.3 30.6 42.6 30.4 41.6L29.2 31.5"
          fill="#247C70"
        />
        <circle cx="15.5" cy="43.2" r="1.8" fill="#E5B994" />
        <circle cx="32.5" cy="43.2" r="1.8" fill="#E5B994" />

        {/* Modern Kurta / Tunic */}
        <path
          d="M17 25C17 22.8 19.8 21.8 24 21.8C28.2 21.8 31 22.8 31 25L32.2 49.5H15.8L17 25Z"
          fill="#247C70"
        />
        {/* Subtle lime trim & neckline */}
        <path d="M21.2 22L24 25.8L26.8 22H21.2Z" fill="#B8E36A" />
        <rect x="16.4" y="46.2" width="15.2" height="2" rx="1" fill="#B8E36A" />

        {/* Neck & Face */}
        <rect x="22.1" y="19" width="3.8" height="3.2" rx="1.2" fill="#E5B994" />
        <circle cx="24" cy="14" r="6" fill="#E5B994" />
        {/* Hair fringe */}
        <path
          d="M18 13.4C18.3 9.8 20.8 7.6 24 7.6C27.2 7.6 29.7 9.8 30 13.4C28.6 11.4 26.5 10.6 24 10.6C21.5 10.6 19.4 11.4 18 13.4Z"
          fill="#1E293B"
        />
        <circle cx="22.1" cy="14.3" r="0.8" fill="#172321" />
        <circle cx="25.9" cy="14.3" r="0.8" fill="#172321" />
      </svg>
    );
  }

  // Default: Neutral modern standing avatar
  return (
    <svg
      width={width}
      height={size}
      viewBox="0 0 48 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Ground anchor shadow */}
      <ellipse cx="24" cy="71" rx="12" ry="3.2" fill="#103B36" fillOpacity="0.28" />
      {/* White outer silhouette halo */}
      <g stroke="#FFFFFF" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
        <circle cx="24" cy="14" r="6.8" fill="#FFFFFF" />
        <path d="M15.4 25.8C15.4 22.8 18.6 21.6 24 21.6C29.4 21.6 32.6 22.8 32.6 25.8L34.2 42H30.8L29.6 67.5H25.2L24 47.8L22.8 67.5H18.4L17.2 42H13.8L15.4 25.8Z" fill="#FFFFFF" />
      </g>

      {/* Shoes */}
      <rect x="18" y="65.2" width="5" height="3.4" rx="1.6" fill="#0F172A" />
      <rect x="25" y="65.2" width="5" height="3.4" rx="1.6" fill="#0F172A" />

      {/* Trousers */}
      <path
        d="M17.8 43.2H30.2L29.4 66H25.2L24 47.6L22.8 66H18.6L17.8 43.2Z"
        fill="#334155"
      />

      {/* Arms */}
      <path
        d="M16 25.8L14 41.5C13.8 42.6 14.6 43.6 15.8 43.6C16.8 43.6 17.6 42.8 17.8 41.8L18.7 31.2"
        fill="#164E48"
      />
      <path
        d="M32 25.8L34 41.5C34.2 42.6 33.4 43.6 32.2 43.6C31.2 43.6 30.4 42.8 30.2 41.8L29.3 31.2"
        fill="#164E48"
      />
      <circle cx="15.6" cy="43.4" r="1.8" fill="#D9B18E" />
      <circle cx="32.4" cy="43.4" r="1.8" fill="#D9B18E" />

      {/* Clean Modern Coat / Tunic */}
      <path
        d="M16.4 25.4C16.4 23 19.3 21.8 24 21.8C28.7 21.8 31.6 23 31.6 25.4L30.8 44H17.2L16.4 25.4Z"
        fill="#164E48"
      />
      {/* Lime scarf / collar highlight */}
      <rect x="19" y="21.8" width="10" height="3.6" rx="1.8" fill="#B8E36A" />
      <path d="M24 25.4V44" stroke="#247C70" strokeWidth="1.4" />

      {/* Neck & Head */}
      <rect x="22" y="19" width="4" height="3.2" rx="1.2" fill="#D9B18E" />
      <circle cx="24" cy="14" r="6.2" fill="#D9B18E" />
      {/* Balanced neutral hair */}
      <path
        d="M17.8 13.8C17.8 9.6 20.4 7.2 24 7.2C27.6 7.2 30.2 9.6 30.2 13.8C28.8 11.7 26.6 10.8 24 10.8C21.4 10.8 19.2 11.7 17.8 13.8Z"
        fill="#1E293B"
      />
      <circle cx="22.1" cy="14.3" r="0.8" fill="#172321" />
      <circle cx="25.9" cy="14.3" r="0.8" fill="#172321" />
    </svg>
  );
};
