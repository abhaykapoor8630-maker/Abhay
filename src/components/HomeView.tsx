import React, { useMemo, useRef, useState } from 'react';
import { ChevronRight, Film, Play, Shuffle, X } from 'lucide-react';
import { BW_HERO_CINEMA } from '../data/bollywood2022';
import { Artist, HistoryEntry, Movie, Track } from '../types/music';
import { ArtistAvatar } from './Artwork';
import { MoviePoster } from './MoviePoster';
import { TrackCard } from './TrackCard';
import { TrackRow } from './TrackRow';

type HomeCategory = 'All' | 'Bollywood 2022' | 'Hindi' | 'English' | 'Punjabi' | 'Haryanvi';
const CATEGORIES: HomeCategory[] = ['All', 'Bollywood 2022', 'Hindi', 'English', 'Punjabi', 'Haryanvi'];

interface HomeViewProps {
  movies: Movie[];
  tracks: Track[];
  artists: Artist[];
  currentTrack: Track | null;
  isPlaying: boolean;
  favorites: string[];
  history: HistoryEntry[];
  onPlayTrack: (track: Track, queue?: Track[]) => void;
  onShuffleTracks: (queue: Track[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onArtistClick: (artistId: string) => void;
  onAttachAudio: (track: Track) => void;
  onOpenReels: (queue?: Track[]) => void;
  onOpenSearch: (preset?: string) => void;
  onOpenLibrary: (tab: 'favorites' | 'recent' | 'playlists') => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  movies,
  tracks,
  artists,
  currentTrack,
  isPlaying,
  favorites,
  history,
  onPlayTrack,
  onShuffleTracks,
  onToggleFavorite,
  onAddToPlaylist,
  onArtistClick,
  onAttachAudio,
  onOpenReels,
  onOpenSearch,
  onOpenLibrary,
}) => {
  const [category, setCategory] = useState<HomeCategory>('All');
  const [selectedMovieId, setSelectedMovieId] = useState<string | null>(null);
  const songsSectionRef = useRef<HTMLDivElement | null>(null);

  const bollywood2022Tracks = useMemo(
    () => tracks.filter((t) => t.isBollywood2022),
    [tracks],
  );

  const selectedMovie = useMemo(
    () => (selectedMovieId ? movies.find((m) => m.id === selectedMovieId) : undefined),
    [movies, selectedMovieId],
  );

  const selectedMovieTracks = useMemo(() => {
    if (!selectedMovie) return [];
    return selectedMovie.songIds
      .map((id) => tracks.find((t) => t.id === id))
      .filter((t): t is Track => Boolean(t));
  }, [selectedMovie, tracks]);

  const popularDisplayedTracks = useMemo(() => {
    if (selectedMovie) return selectedMovieTracks;
    if (category === 'Bollywood 2022') return bollywood2022Tracks;
    if (category === 'Hindi') return tracks.filter((t) => t.language === 'Hindi');
    if (category === 'English') {
      return tracks.filter((t) => t.language === 'English' || t.language === 'Hollywood' || t.language === 'International');
    }
    if (category === 'Punjabi') return tracks.filter((t) => t.language === 'Punjabi');
    if (category === 'Haryanvi') return tracks.filter((t) => t.language === 'Haryanvi');
    return bollywood2022Tracks.slice(0, 18);
  }, [selectedMovie, selectedMovieTracks, category, bollywood2022Tracks, tracks]);

  const hindiTracks = useMemo(() => tracks.filter((t) => t.language === 'Hindi').slice(0, 5), [tracks]);
  const punjabiTracks = useMemo(() => tracks.filter((t) => t.language === 'Punjabi').slice(0, 5), [tracks]);
  const haryanviTracks = useMemo(() => tracks.filter((t) => t.language === 'Haryanvi'), [tracks]);
  const englishTracks = useMemo(
    () => tracks.filter((t) => t.language === 'English' || t.language === 'International').slice(0, 5),
    [tracks],
  );
  const fullStreamTracks = useMemo(
    () => tracks.filter((t) => t.audioType === 'stream'),
    [tracks],
  );

  const recentlyPlayed = useMemo(() => {
    const seen = new Set<string>();
    const list: Track[] = [];
    for (const h of history) {
      if (seen.has(h.trackId)) continue;
      const found = tracks.find((t) => t.id === h.trackId);
      if (found) {
        seen.add(h.trackId);
        list.push(found);
      }
      if (list.length >= 5) break;
    }
    return list;
  }, [history, tracks]);

  const handleViewMovieSongs = (movieId: string) => {
    setSelectedMovieId(movieId);
    setTimeout(() => {
      songsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const renderGrid = (items: Track[]) => (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((track) => (
        <TrackCard
          key={track.id}
          track={track}
          isActive={currentTrack?.id === track.id}
          isPlaying={isPlaying}
          isFavorite={favorites.includes(track.id)}
          onPlay={(t) => onPlayTrack(t, items)}
          onToggleFavorite={onToggleFavorite}
          onAddToPlaylist={onAddToPlaylist}
          onArtistClick={onArtistClick}
        />
      ))}
    </div>
  );

  const spotlightTrack = tracks.find((t) => t.audioType === 'synth' || t.audioType === 'stream') || tracks[0];

  return (
    <div className="space-y-11 pb-8">
      {/* Black & White Editorial Cinema Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-black/10 bg-black dark:border-white/12">
        <img
          src={BW_HERO_CINEMA}
          alt="Monochrome music recording stage and grand piano under a single spotlight"
          referrerPolicy="no-referrer"
          className="h-[300px] sm:h-[340px] lg:h-[370px] w-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />

        <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8 lg:p-10 max-w-2xl">
          <div className="text-xs font-mono uppercase tracking-[0.2em] text-neutral-300">
            Bollywood Music · 2022 Collection
          </div>

          <h1 className="mt-2 font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white [text-wrap:balance]">
            Every anthem, played directly in the app
          </h1>

          <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-neutral-300 max-w-xl">
            Full-length legal streaming across Hindi, English, Punjabi, and Haryanvi originals plus Audius Open Network releases — alongside {movies.length} Bollywood 2022 soundtracks ready for your licensed local files.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {spotlightTrack && (
              <button
                type="button"
                onClick={() => onPlayTrack(spotlightTrack, bollywood2022Tracks)}
                className="flex h-11 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-black hover:bg-neutral-200 transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Play {spotlightTrack.title}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenReels(bollywood2022Tracks)}
              className="flex h-11 items-center gap-2 rounded-full border border-white/30 bg-black/45 px-5 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/15 transition-colors whitespace-nowrap shrink-0"
            >
              <Film className="h-4 w-4" />
              <span>Music Reels</span>
            </button>
          </div>
        </div>
      </section>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {CATEGORIES.map((cat) => {
          const active = category === cat && !selectedMovieId;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setSelectedMovieId(null);
              }}
              className={`rounded-full px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-black text-white dark:bg-white dark:text-black'
                  : 'border border-black/12 bg-white text-neutral-700 hover:border-black/40 dark:border-white/12 dark:bg-[#0e0e0e] dark:text-neutral-300 dark:hover:border-white/40'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Bollywood Movies – 2022 Poster Grid */}
      {(category === 'All' || category === 'Bollywood 2022') && (
        <section id="2022" className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-black dark:text-white">
                Bollywood Movies – 2022
              </h2>
              <p className="mt-0.5 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
                {movies.length} movies · Tap any poster or View Songs to play its soundtrack in-app
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenSearch('2022')}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              <span>Search catalog</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {movies.map((movie) => {
              const isSelected = selectedMovieId === movie.id;
              return (
                <div
                  key={movie.id}
                  className={`group flex flex-col overflow-hidden rounded-xl border transition-colors ${
                    isSelected
                      ? 'border-black bg-neutral-100 dark:border-white dark:bg-[#1a1a1a]'
                      : 'border-black/10 bg-white hover:border-black/30 dark:border-white/10 dark:bg-[#0e0e0e] dark:hover:border-white/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleViewMovieSongs(movie.id)}
                    className="aspect-[3/4] w-full overflow-hidden text-left"
                  >
                    <MoviePoster movie={movie} className="h-full w-full" />
                  </button>

                  <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
                    <div className="min-w-0">
                      <h4 className="font-display text-sm font-bold text-black dark:text-white truncate">
                        {movie.title}
                      </h4>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                        Bollywood Movie · {movie.year}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleViewMovieSongs(movie.id)}
                      className={`w-full rounded-full py-2 text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'bg-black text-white dark:bg-white dark:text-black'
                          : 'bg-neutral-100 text-black hover:bg-black hover:text-white dark:bg-white/10 dark:text-white dark:hover:bg-white dark:hover:text-black'
                      }`}
                    >
                      {isSelected ? 'Viewing Songs' : 'View Songs'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Selected Movie or Category Popular Songs */}
      <section id="popular" ref={songsSectionRef} className="scroll-mt-20 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-black dark:text-white">
              {selectedMovie
                ? `${selectedMovie.title} (2022)`
                : category === 'All'
                  ? 'Popular Songs – 2022'
                  : `${category} Songs`}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
              {selectedMovie
                ? `${selectedMovie.director} · Music by ${selectedMovie.composer} · ${selectedMovieTracks.length} songs`
                : 'Complete full-length tracks only — 30-second previews disabled. Unlicensed tracks are marked unavailable until a local file is attached.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {popularDisplayedTracks.length > 0 && (
              <button
                type="button"
                onClick={() => onShuffleTracks(popularDisplayedTracks)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/15 px-4 text-xs font-medium text-neutral-800 hover:bg-black hover:text-white dark:border-white/15 dark:text-neutral-200 dark:hover:bg-white dark:hover:text-black transition-colors"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Shuffle</span>
              </button>
            )}
            {selectedMovie && (
              <button
                type="button"
                onClick={() => setSelectedMovieId(null)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-black text-white dark:bg-white dark:text-black px-4 text-xs font-medium"
              >
                <X className="h-3.5 w-3.5" />
                <span>Show All</span>
              </button>
            )}
          </div>
        </div>

        <div className="divide-y divide-black/[0.06] rounded-xl border border-black/10 bg-white p-2 dark:divide-white/[0.06] dark:border-white/10 dark:bg-[#0d0d0d]">
          {popularDisplayedTracks.map((track, idx) => (
            <TrackRow
              key={track.id}
              index={idx}
              track={track}
              isActive={currentTrack?.id === track.id}
              isPlaying={isPlaying}
              isFavorite={favorites.includes(track.id)}
              onPlay={(t) => onPlayTrack(t, popularDisplayedTracks)}
              onToggleFavorite={onToggleFavorite}
              onAddToPlaylist={onAddToPlaylist}
              onArtistClick={onArtistClick}
              onAttachAudio={onAttachAudio}
            />
          ))}
        </div>

        {category === 'All' && !selectedMovie && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setCategory('Bollywood 2022')}
              className="rounded-full border border-black/15 px-5 py-2 text-xs font-semibold text-black hover:bg-black hover:text-white dark:border-white/20 dark:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
            >
              Show All {bollywood2022Tracks.length} Songs from 2022
            </button>
          </div>
        )}
      </section>

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && category === 'All' && (
        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-black dark:text-white">
              Recently Played
            </h2>
            <button
              type="button"
              onClick={() => onOpenLibrary('recent')}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white"
            >
              <span>See all</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {renderGrid(recentlyPlayed)}
        </section>
      )}

      {/* Multi-Language Categories */}
      {category === 'All' && (
        <>
          <section className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-black dark:text-white">
                  Hindi Originals
                </h2>
                <p className="text-xs text-neutral-500">Full-length royalty-free studio tracks</p>
              </div>
              <button
                type="button"
                onClick={() => setCategory('Hindi')}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white"
              >
                <span>View all</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {renderGrid(hindiTracks)}
          </section>

          <section className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-black dark:text-white">
                  Punjabi Hits
                </h2>
                <p className="text-xs text-neutral-500">Full-length dhol, trap, and night-drive grooves</p>
              </div>
              <button
                type="button"
                onClick={() => setCategory('Punjabi')}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white"
              >
                <span>View all</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {renderGrid(punjabiTracks)}
          </section>

          <section className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-black dark:text-white">
                  Haryanvi Beats
                </h2>
                <p className="text-xs text-neutral-500">High-energy folk basslines & EDM drops</p>
              </div>
              <button
                type="button"
                onClick={() => setCategory('Haryanvi')}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white"
              >
                <span>View all</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {renderGrid(haryanviTracks)}
          </section>

          <section className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-black dark:text-white">
                  English &amp; International
                </h2>
                <p className="text-xs text-neutral-500">Pop, R&amp;B, hip-hop, and late-night lo-fi</p>
              </div>
              <button
                type="button"
                onClick={() => setCategory('English')}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white"
              >
                <span>View all</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            {renderGrid(englishTracks)}
          </section>

          {fullStreamTracks.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-end justify-between">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-black dark:text-white">
                    Open Network · Full-Length
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Verified full-length independent streams via Audius Open Network
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSearch('')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-black dark:text-neutral-400 dark:hover:text-white"
                >
                  <span>Explore more</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
              {renderGrid(fullStreamTracks.slice(0, 10))}
            </section>
          )}

          {/* Featured Artists Strip */}
          <section className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-black dark:text-white">
              Featured Singers
            </h2>
            <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
              {artists.slice(0, 12).map((artist) => (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() => onArtistClick(artist.id)}
                  className="group flex w-28 sm:w-32 shrink-0 flex-col items-center gap-2 rounded-xl p-2.5 text-center hover:bg-black/[0.04] dark:hover:bg-white/[0.05] transition-colors"
                >
                  <ArtistAvatar
                    artist={artist}
                    className="h-20 w-20 sm:h-24 sm:w-24 transition-transform duration-200 group-hover:scale-105"
                  />
                  <span className="w-full truncate text-xs font-semibold text-black dark:text-white">
                    {artist.name}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Preserved Footer */}
      <footer className="border-t border-black/10 pt-8 pb-4 text-center text-xs text-neutral-500 dark:border-white/10">
        © 2026 Bollywood Music Collection · Full-length legal streaming via Audius Open Network, original studio tracks, and local licensed audio import. No 30-second previews.
      </footer>
    </div>
  );
};
