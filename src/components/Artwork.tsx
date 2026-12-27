import React, { useState } from 'react';
import { Artist, Track } from '../types/music';

interface TrackArtworkProps {
  track: Track;
  className?: string;
}

export const TrackArtwork: React.FC<TrackArtworkProps> = ({ track, className = '' }) => {
  const [imgError, setImgError] = useState(false);
  const showImage = Boolean(track.coverImage) && !imgError;

  if (showImage) {
    return (
      <div className={`relative overflow-hidden bg-neutral-900 ${className}`}>
        <img
          src={track.coverImage}
          alt={`${track.title} by ${track.artistName}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`h-full w-full object-cover ${
            track.isBollywood2022 && track.audioType === 'unavailable'
              ? 'grayscale contrast-110'
              : 'grayscale-[35%] contrast-105'
          }`}
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-neutral-800 via-neutral-900 to-black select-none ${className}`}
      aria-label={`${track.title} album art`}
    >
      <svg
        viewBox="0 0 200 200"
        className="h-full w-full opacity-50"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {track.coverMotif === 'waves' && (
          <g fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5">
            <path d="M-10 120 Q 45 70, 100 115 T 210 105" />
            <path d="M-10 138 Q 48 88, 104 132 T 210 122" strokeOpacity="0.65" />
            <path d="M-10 156 Q 52 108, 108 150 T 210 140" strokeOpacity="0.35" />
            <circle cx="145" cy="54" r="22" fill="rgba(255,255,255,0.12)" />
          </g>
        )}
        {track.coverMotif === 'vinyl' && (
          <g>
            <circle cx="100" cy="100" r="76" fill="rgba(0,0,0,0.55)" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
            <circle cx="100" cy="100" r="56" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <circle cx="100" cy="100" r="38" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
            <circle cx="100" cy="100" r="22" fill="rgba(255,255,255,0.85)" />
            <circle cx="100" cy="100" r="5" fill="#090909" />
          </g>
        )}
        {track.coverMotif === 'prism' && (
          <g fill="none" stroke="rgba(255,255,255,0.48)" strokeWidth="1.4">
            <polygon points="100,26 168,148 32,148" fill="rgba(255,255,255,0.06)" />
            <polygon points="100,56 144,134 56,134" />
            <line x1="0" y1="112" x2="88" y2="86" />
            <line x1="112" y1="86" x2="200" y2="68" />
          </g>
        )}
        {track.coverMotif === 'orbits' && (
          <g fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2">
            <ellipse cx="100" cy="100" rx="74" ry="30" transform="rotate(-24 100 100)" />
            <ellipse cx="100" cy="100" rx="64" ry="24" transform="rotate(28 100 100)" />
            <circle cx="100" cy="100" r="20" fill="rgba(255,255,255,0.14)" />
            <circle cx="152" cy="74" r="5" fill="#ffffff" stroke="none" />
          </g>
        )}
        {track.coverMotif === 'bars' && (
          <g fill="rgba(255,255,255,0.34)">
            {[28, 48, 68, 88, 108, 128, 148, 168].map((x, idx) => {
              const h = [46, 86, 118, 72, 134, 92, 64, 42][idx];
              return (
                <rect
                  key={x}
                  x={x - 5}
                  y={165 - h}
                  width="10"
                  height={h}
                  rx="5"
                  fill="rgba(255,255,255,0.55)"
                  fillOpacity={idx === 4 ? 0.9 : 0.28 + (idx % 3) * 0.16}
                />
              );
            })}
          </g>
        )}
        {track.coverMotif === 'horizon' && (
          <g>
            <circle cx="100" cy="112" r="46" fill="rgba(255,255,255,0.22)" />
            <rect x="0" y="114" width="200" height="86" fill="rgba(6,6,6,0.65)" />
            <line x1="20" y1="126" x2="180" y2="126" stroke="rgba(255,255,255,0.32)" strokeWidth="1" />
            <line x1="38" y1="142" x2="162" y2="142" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
          </g>
        )}
      </svg>
    </div>
  );
};

interface ArtistAvatarProps {
  artist: Artist;
  className?: string;
}

export const ArtistAvatar: React.FC<ArtistAvatarProps> = ({ artist, className = '' }) => {
  const [imgError, setImgError] = useState(false);

  if (artist.imageUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden rounded-full bg-neutral-900 ${className}`}>
        <img
          src={artist.imageUrl}
          alt={artist.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover grayscale contrast-110"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-neutral-700 via-neutral-900 to-black font-display font-bold text-white ring-1 ring-white/15 select-none ${className}`}
      aria-label={artist.name}
    >
      <span className="tracking-tight text-[clamp(0.85rem,30%,1.85rem)]">{artist.initials}</span>
    </div>
  );
};
