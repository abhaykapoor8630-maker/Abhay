import React, { useState } from 'react';
import { Movie } from '../types/music';

interface MoviePosterProps {
  movie: Movie;
  className?: string;
}

export const MoviePoster: React.FC<MoviePosterProps> = ({ movie, className = '' }) => {
  const [imgError, setImgError] = useState(false);

  if (movie.posterImage && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-neutral-900 select-none ${className}`}>
        <img
          src={movie.posterImage}
          alt={`${movie.title} (${movie.year}) poster`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover grayscale contrast-110 transition-transform duration-500 group-hover:scale-105"
          style={movie.posterScale ? { transform: `scale(${movie.posterScale})` } : undefined}
          loading="lazy"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10" />
        <div className="pointer-events-none absolute top-3 left-3 font-mono text-[10px] tracking-widest text-white/75">
          {movie.catalogIndex}
        </div>
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-white">
          <span className="font-mono text-[10px] uppercase tracking-wider text-white/80">
            {movie.year}
          </span>
          <span className="font-mono text-[10px] text-white/75 tabular-nums">
            {movie.songIds.length} songs
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-neutral-900 via-neutral-950 to-black p-4 text-white select-none ${className}`}
      aria-label={`${movie.title} poster`}
    >
      {/* Subtle editorial monochrome SVG motif */}
      <svg
        viewBox="0 0 240 320"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.16]"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {movie.posterMotif === 'arch' && (
          <g fill="none" stroke="white" strokeWidth="1.2">
            <path d="M50 320 V150 Q120 40 190 150 V320" />
            <path d="M74 320 V162 Q120 82 166 162 V320" />
            <circle cx="120" cy="70" r="18" />
          </g>
        )}
        {movie.posterMotif === 'vinyl' && (
          <g fill="none" stroke="white" strokeWidth="1.2">
            <circle cx="120" cy="175" r="95" />
            <circle cx="120" cy="175" r="72" />
            <circle cx="120" cy="175" r="50" />
            <circle cx="120" cy="175" r="24" fill="white" fillOpacity="0.12" />
          </g>
        )}
        {movie.posterMotif === 'noir' && (
          <g stroke="white" strokeWidth="1">
            <line x1="0" y1="60" x2="240" y2="260" />
            <line x1="0" y1="100" x2="240" y2="300" />
            <line x1="0" y1="20" x2="240" y2="220" />
            <line x1="120" y1="0" x2="120" y2="320" strokeOpacity="0.4" />
          </g>
        )}
        {movie.posterMotif === 'waves' && (
          <g fill="none" stroke="white" strokeWidth="1.2">
            <path d="M-10 180 Q 60 110, 120 175 T 250 170" />
            <path d="M-10 210 Q 60 140, 120 205 T 250 200" />
            <path d="M-10 240 Q 60 170, 120 235 T 250 230" />
          </g>
        )}
        {movie.posterMotif === 'prism' && (
          <g fill="none" stroke="white" strokeWidth="1.2">
            <polygon points="120,60 205,235 35,235" />
            <polygon points="120,100 180,220 60,220" />
            <line x1="0" y1="150" x2="120" y2="120" />
            <line x1="120" y1="120" x2="240" y2="180" />
          </g>
        )}
        {movie.posterMotif === 'horizon' && (
          <g fill="none" stroke="white" strokeWidth="1.2">
            <circle cx="120" cy="180" r="46" fill="white" fillOpacity="0.08" />
            <line x1="10" y1="180" x2="230" y2="180" />
            <line x1="30" y1="205" x2="210" y2="205" />
            <line x1="55" y1="230" x2="185" y2="230" />
          </g>
        )}
      </svg>

      <div className="relative flex items-center justify-between font-mono text-[10px] tracking-widest text-neutral-400">
        <span>{movie.catalogIndex}</span>
        <span>{movie.year}</span>
      </div>

      <div className="relative space-y-1.5">
        <div className="font-display text-xl sm:text-2xl font-bold leading-[1.08] tracking-tight text-white [text-wrap:balance]">
          {movie.title}
        </div>
        <div className="h-[1px] w-10 bg-white/40" />
        <div className="flex items-center justify-between pt-1 text-[10px] text-neutral-400 font-mono">
          <span className="truncate pr-2">{movie.composer.split(',')[0]}</span>
          <span className="shrink-0 tabular-nums">{movie.songIds.length} songs</span>
        </div>
      </div>
    </div>
  );
};
