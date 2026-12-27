import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Edit3,
  Heart,
  History,
  ListMusic,
  LogOut,
  Moon,
  Play,
  Plus,
  Shuffle,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { ALL_LANGUAGES } from '../data/catalog';
import { HistoryEntry, Language, LibraryState, Track, UserSession } from '../types/music';
import { formatTime, loginLocalAccount, registerLocalAccount } from '../utils/storage';
import { TrackRow } from './TrackRow';

type ProfileLibraryTab = 'favorites' | 'playlists' | 'local' | 'history';

interface ProfileViewProps {
  session: UserSession;
  library: LibraryState;
  tracks: Track[];
  theme: 'dark' | 'light';
  currentTrack: Track | null;
  isPlaying: boolean;
  onToggleTheme: () => void;
  onSessionChange: (s: UserSession) => void;
  onClearHistory: () => void;
  onImportAudioFiles: (files: FileList) => void;
  onPlayTrack: (track: Track, queue?: Track[]) => void;
  onShuffleTracks: (queue: Track[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onAddToPlaylist: (track: Track) => void;
  onCreatePlaylist: (name: string, description: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  onArtistClick: (artistId: string) => void;
  onAttachAudio: (track: Track) => void;
  onNotify: (msg: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  session,
  library,
  tracks,
  theme,
  currentTrack,
  isPlaying,
  onToggleTheme,
  onSessionChange,
  onClearHistory,
  onImportAudioFiles,
  onPlayTrack,
  onShuffleTracks,
  onToggleFavorite,
  onAddToPlaylist,
  onCreatePlaylist,
  onDeletePlaylist,
  onRemoveTrackFromPlaylist,
  onArtistClick,
  onAttachAudio,
  onNotify,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Profile editor state
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState(session.name);
  const [editBio, setEditBio] = useState(session.bio);

  // Personal library manager state
  const [libTab, setLibTab] = useState<ProfileLibraryTab>('favorites');
  const [newPlName, setNewPlName] = useState('');
  const [newPlDesc, setNewPlDesc] = useState('');
  const [expandedPlId, setExpandedPlId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const favoriteTracks = useMemo(
    () => library.favorites.map((id) => tracks.find((t) => t.id === id)).filter((t): t is Track => Boolean(t)),
    [library.favorites, tracks],
  );

  const localTracks = useMemo(
    () => tracks.filter((t) => t.audioType === 'local'),
    [tracks],
  );

  const historyTracks = useMemo(() => {
    const out: Array<{ entry: HistoryEntry; track: Track }> = [];
    for (const h of library.history) {
      const tr = tracks.find((t) => t.id === h.trackId);
      if (tr) out.push({ entry: h, track: tr });
      if (out.length >= 12) break;
    }
    return out;
  }, [library.history, tracks]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    try {
      const res =
        authMode === 'signup'
          ? await registerLocalAccount(name, email, password)
          : await loginLocalAccount(email, password);
      if (!res.ok) {
        setAuthError(res.error);
      } else {
        onSessionChange(res.session);
        setEditName(res.session.name);
        setEditBio(res.session.bio);
        setName('');
        setEmail('');
        setPassword('');
        onNotify(authMode === 'signup' ? `Welcome, ${res.session.name}!` : `Signed in as ${res.session.name}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = () => {
    onSessionChange({
      userId: 'guest',
      name: 'Listener',
      email: '',
      bio: 'Exploring Bollywood 2022, Hindi, Punjabi, Haryanvi, and English music.',
      preferredLanguages: ['Bollywood', 'Hindi', 'Punjabi', 'English'],
      isGuest: true,
    });
    setEditingProfile(false);
    onNotify('Signed out to Guest session.');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = editName.trim();
    if (!trimmedName) return;
    onSessionChange({
      ...session,
      name: trimmedName,
      bio: editBio.trim() || session.bio,
    });
    setEditingProfile(false);
    onNotify('Profile updated.');
  };

  const togglePreferredLang = (lang: Language) => {
    const exists = session.preferredLanguages.includes(lang);
    const next = exists
      ? session.preferredLanguages.filter((l) => l !== lang)
      : [...session.preferredLanguages, lang];
    onSessionChange({ ...session, preferredLanguages: next });
  };

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed, newPlDesc.trim() || 'Custom personal playlist');
    setNewPlName('');
    setNewPlDesc('');
  };

  const listeningMins = Math.max(1, Math.round(library.totalListeningSec / 60));

  const profileTabs: Array<{
    id: ProfileLibraryTab;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'favorites', label: 'Favorites', count: favoriteTracks.length, icon: Heart },
    { id: 'playlists', label: 'Playlists', count: library.playlists.length, icon: ListMusic },
    { id: 'local', label: 'Local Files', count: localTracks.length, icon: Upload },
    { id: 'history', label: 'Recently Played', count: historyTracks.length, icon: History },
  ];

  return (
    <div className="space-y-8 pb-8">
      <section className="flex flex-col gap-6 rounded-2xl border border-black/10 bg-white p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between dark:border-white/10 dark:bg-[#0e0e0e]">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-black font-display text-2xl font-bold text-white dark:bg-white dark:text-black">
            {session.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-black dark:text-white truncate">
              {session.name}
            </h1>
            <p className="text-xs sm:text-sm text-neutral-500 truncate">
              {session.isGuest ? 'Guest session · Local browser library' : session.email}
            </p>
            <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">{session.bio}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!session.isGuest && (
            <button
              type="button"
              onClick={() => {
                setEditName(session.name);
                setEditBio(session.bio);
                setEditingProfile((v) => !v);
              }}
              className="flex h-10 items-center gap-2 rounded-full border border-black/15 px-4 text-xs font-medium text-black hover:bg-black hover:text-white dark:border-white/20 dark:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
            >
              <Edit3 className="h-4 w-4" />
              <span>{editingProfile ? 'Cancel Edit' : 'Edit Profile'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-10 items-center gap-2 rounded-full border border-black/15 px-4 text-xs font-medium text-black hover:bg-black hover:text-white dark:border-white/20 dark:text-white dark:hover:bg-white dark:hover:text-black transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          {!session.isGuest && (
            <button
              type="button"
              onClick={handleSignOut}
              className="flex h-10 items-center gap-2 rounded-full border border-black/15 px-4 text-xs font-medium text-neutral-700 hover:bg-black hover:text-white dark:border-white/20 dark:text-neutral-300 dark:hover:bg-white dark:hover:text-black transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </section>

      {editingProfile && !session.isGuest && (
        <form
          onSubmit={handleSaveProfile}
          className="grid gap-3 rounded-2xl border border-black/10 bg-white p-5 sm:grid-cols-[1fr_2fr_auto] dark:border-white/10 dark:bg-[#0e0e0e]"
        >
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            placeholder="Display name"
            required
            className="rounded-xl border border-black/15 bg-neutral-50 px-3.5 py-2.5 text-sm text-black dark:border-white/15 dark:bg-[#161616] dark:text-white"
          />
          <input
            type="text"
            value={editBio}
            onChange={(e) => setEditBio(e.target.value)}
            placeholder="Short listener bio"
            className="rounded-xl border border-black/15 bg-neutral-50 px-3.5 py-2.5 text-sm text-black dark:border-white/15 dark:bg-[#161616] dark:text-white"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-black px-5 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-black"
          >
            <Check className="h-4 w-4" />
            <span>Save</span>
          </button>
        </form>
      )}

      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="rounded-xl border border-black/10 bg-white p-4 dark:border-white/10 dark:bg-[#0e0e0e]">
          <div className="text-xs text-neutral-500">Listening Time</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-black dark:text-white">
            {listeningMins} min
          </div>
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4 dark:border-white/10 dark:bg-[#0e0e0e]">
          <div className="text-xs text-neutral-500">Favorites</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-black dark:text-white">
            {library.favorites.length}
          </div>
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4 dark:border-white/10 dark:bg-[#0e0e0e]">
          <div className="text-xs text-neutral-500">Playlists</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-black dark:text-white">
            {library.playlists.length}
          </div>
        </div>
        <div className="rounded-xl border border-black/10 bg-white p-4 dark:border-white/10 dark:bg-[#0e0e0e]">
          <div className="text-xs text-neutral-500">Local Full Tracks</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-black dark:text-white">
            {localTracks.length}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0e0e0e]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-black dark:text-white" />
              <h2 className="font-display text-lg font-bold text-black dark:text-white">
                {session.isGuest ? 'Account Sign In & Register' : 'Preferences'}
              </h2>
            </div>

            {session.isGuest && (
              <div className="flex rounded-lg bg-neutral-100 p-0.5 dark:bg-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthError(null);
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-medium ${
                    authMode === 'signup'
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  Register
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-medium ${
                    authMode === 'login'
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  Login
                </button>
              </div>
            )}
          </div>

          {session.isGuest ? (
            <form onSubmit={handleAuthSubmit} className="mt-4 space-y-3">
              {authMode === 'signup' && (
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  required
                  className="w-full rounded-xl border border-black/15 bg-neutral-50 px-3.5 py-2.5 text-sm text-black placeholder:text-neutral-400 dark:border-white/15 dark:bg-[#161616] dark:text-white"
                />
              )}
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                required
                className="w-full rounded-xl border border-black/15 bg-neutral-50 px-3.5 py-2.5 text-sm text-black placeholder:text-neutral-400 dark:border-white/15 dark:bg-[#161616] dark:text-white"
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min. 6 characters)"
                required
                className="w-full rounded-xl border border-black/15 bg-neutral-50 px-3.5 py-2.5 text-sm text-black placeholder:text-neutral-400 dark:border-white/15 dark:bg-[#161616] dark:text-white"
              />
              {authError && <p className="text-xs text-neutral-700 dark:text-neutral-300 underline">{authError}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-black py-2.5 text-sm font-semibold text-white hover:opacity-90 dark:bg-white dark:text-black disabled:opacity-50"
              >
                {authMode === 'signup' ? 'Create Account' : 'Sign In'}
              </button>
              <p className="text-[11px] text-neutral-500">
                Accounts, favorites, and custom playlists are saved locally in your browser with salted SHA-256 hashing.
              </p>
            </form>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="text-xs font-medium text-neutral-500">Preferred Languages</div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_LANGUAGES.map((lang) => {
                  const active = session.preferredLanguages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => togglePreferredLang(lang)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'bg-black text-white dark:bg-white dark:text-black'
                          : 'bg-neutral-100 text-neutral-600 dark:bg-white/10 dark:text-neutral-300'
                      }`}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white p-6 dark:border-white/10 dark:bg-[#0e0e0e]">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-black dark:text-white" />
              <h2 className="font-display text-lg font-bold text-black dark:text-white">
                Import Licensed Audio Files
              </h2>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              Add your own licensed MP3, WAV, M4A, or OGG files from your device to play full-length from beginning to end across the player and Reels feed.
            </p>
          </div>

          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              multiple
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onImportAudioFiles(e.target.files);
                  e.target.value = '';
                }
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-black/25 bg-neutral-50 py-4 text-sm font-semibold text-black hover:bg-neutral-100 dark:border-white/25 dark:bg-white/5 dark:text-white dark:hover:bg-white/10 transition-colors"
            >
              <Upload className="h-4 w-4" />
              <span>Choose Audio Files</span>
            </button>
            <p className="text-[11px] leading-relaxed text-neutral-500">
              Full-length playback policy: All 30-second preview clips have been removed. Playable tracks use authorized full-length streams from the Audius Open Network, complete original studio tracks, or your imported local files. Commercial songs without an authorized full-length stream are clearly marked unavailable.
            </p>
          </div>
        </section>
      </div>

      {/* Personal Library, Favorites & Custom Playlists Manager */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-black dark:text-white">
            Manage Personal Library
          </h2>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {profileTabs.map(({ id, label, count, icon: Icon }) => {
              const active = libTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLibTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-black text-white dark:bg-white dark:text-black'
                      : 'bg-neutral-100 text-neutral-600 hover:text-black dark:bg-white/10 dark:text-neutral-300 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                  <span className="font-mono text-[10px] opacity-75">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {libTab === 'favorites' && (
          <div className="space-y-3">
            {favoriteTracks.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onPlayTrack(favoriteTracks[0], favoriteTracks)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-black px-4 text-xs font-semibold text-white dark:bg-white dark:text-black"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Play All Favorites</span>
                </button>
                <button
                  type="button"
                  onClick={() => onShuffleTracks(favoriteTracks)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/15 px-4 text-xs font-medium text-black dark:border-white/15 dark:text-white"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Shuffle</span>
                </button>
              </div>
            )}
            {favoriteTracks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-black/15 py-10 text-center text-sm text-neutral-500 dark:border-white/15">
                No favorites saved yet. Tap the heart icon on any track to save it here.
              </div>
            ) : (
              <div className="divide-y divide-black/[0.06] rounded-xl border border-black/10 bg-white p-2 dark:divide-white/[0.06] dark:border-white/10 dark:bg-[#0d0d0d]">
                {favoriteTracks.map((track, idx) => (
                  <TrackRow
                    key={track.id}
                    index={idx}
                    track={track}
                    isActive={currentTrack?.id === track.id}
                    isPlaying={isPlaying}
                    isFavorite={true}
                    onPlay={(t) => onPlayTrack(t, favoriteTracks)}
                    onToggleFavorite={onToggleFavorite}
                    onAddToPlaylist={onAddToPlaylist}
                    onArtistClick={onArtistClick}
                    onAttachAudio={onAttachAudio}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {libTab === 'playlists' && (
          <div className="space-y-4">
            <form
              onSubmit={handleCreatePlaylist}
              className="grid gap-3 rounded-xl border border-black/10 bg-white p-4 sm:grid-cols-[1fr_1fr_auto] dark:border-white/10 dark:bg-[#0e0e0e]"
            >
              <input
                type="text"
                value={newPlName}
                onChange={(e) => setNewPlName(e.target.value)}
                placeholder="New playlist name..."
                required
                className="rounded-lg border border-black/15 bg-neutral-50 px-3 py-2 text-sm text-black placeholder:text-neutral-400 dark:border-white/15 dark:bg-[#161616] dark:text-white"
              />
              <input
                type="text"
                value={newPlDesc}
                onChange={(e) => setNewPlDesc(e.target.value)}
                placeholder="Short description..."
                className="rounded-lg border border-black/15 bg-neutral-50 px-3 py-2 text-sm text-black placeholder:text-neutral-400 dark:border-white/15 dark:bg-[#161616] dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-black"
              >
                <Plus className="h-4 w-4" />
                <span>Create</span>
              </button>
            </form>

            <div className="space-y-3">
              {library.playlists.map((pl) => {
                const plTracks = pl.trackIds
                  .map((id) => tracks.find((t) => t.id === id))
                  .filter((t): t is Track => Boolean(t));
                const isExpanded = expandedPlId === pl.id;
                return (
                  <div
                    key={pl.id}
                    className="overflow-hidden rounded-xl border border-black/10 bg-white dark:border-white/10 dark:bg-[#0e0e0e]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <button
                        type="button"
                        onClick={() => setExpandedPlId(isExpanded ? null : pl.id)}
                        className="flex items-center gap-3 text-left min-w-0 flex-1"
                      >
                        <span
                          className="h-10 w-10 shrink-0 rounded-lg border border-black/10 dark:border-white/15"
                          style={{ background: `linear-gradient(135deg, ${pl.accentFrom}, ${pl.accentTo})` }}
                        />
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold text-black dark:text-white truncate">
                            {pl.name}
                          </div>
                          <div className="text-xs text-neutral-500 truncate">
                            {plTracks.length} songs · {pl.description}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5">
                        {plTracks.length > 0 && (
                          <button
                            type="button"
                            onClick={() => onPlayTrack(plTracks[0], plTracks)}
                            className="inline-flex h-8 items-center gap-1 rounded-full bg-black px-3 text-xs font-semibold text-white dark:bg-white dark:text-black"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            <span>Play</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setExpandedPlId(isExpanded ? null : pl.id)}
                          className="rounded-full border border-black/15 px-3 py-1 text-xs font-medium text-neutral-700 dark:border-white/15 dark:text-neutral-300"
                        >
                          {isExpanded ? 'Hide' : 'Manage'}
                        </button>
                        {!pl.isSystem && (
                          <button
                            type="button"
                            onClick={() => onDeletePlaylist(pl.id)}
                            aria-label={`Delete playlist ${pl.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-500 hover:bg-black/5 hover:text-black dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-black/10 p-2 dark:border-white/10">
                        {plTracks.length === 0 ? (
                          <p className="py-6 text-center text-xs text-neutral-500">
                            This playlist is empty. Tap + on any song to add it.
                          </p>
                        ) : (
                          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                            {plTracks.map((track, idx) => (
                              <TrackRow
                                key={track.id}
                                index={idx}
                                track={track}
                                isActive={currentTrack?.id === track.id}
                                isPlaying={isPlaying}
                                isFavorite={library.favorites.includes(track.id)}
                                onPlay={(t) => onPlayTrack(t, plTracks)}
                                onToggleFavorite={onToggleFavorite}
                                onAddToPlaylist={onAddToPlaylist}
                                onArtistClick={onArtistClick}
                                onAttachAudio={onAttachAudio}
                                onRemove={() => onRemoveTrackFromPlaylist(pl.id, track.id)}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {libTab === 'local' && (
          localTracks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-black/15 py-10 text-center text-sm text-neutral-500 dark:border-white/15">
              No local audio files imported yet. Use Import Licensed Audio Files above to add full-length MP3, WAV, M4A, or OGG files.
            </div>
          ) : (
            <div className="divide-y divide-black/[0.06] rounded-xl border border-black/10 bg-white p-2 dark:divide-white/[0.06] dark:border-white/10 dark:bg-[#0d0d0d]">
              {localTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  index={idx}
                  track={track}
                  isActive={currentTrack?.id === track.id}
                  isPlaying={isPlaying}
                  isFavorite={library.favorites.includes(track.id)}
                  onPlay={(t) => onPlayTrack(t, localTracks)}
                  onToggleFavorite={onToggleFavorite}
                  onAddToPlaylist={onAddToPlaylist}
                  onArtistClick={onArtistClick}
                  onAttachAudio={onAttachAudio}
                />
              ))}
            </div>
          )
        )}

        {libTab === 'history' && (
          <div className="space-y-3">
            <div className="flex items-center justify-end">
              {historyTracks.length > 0 && (
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-black dark:hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear History</span>
                </button>
              )}
            </div>

            {historyTracks.length === 0 ? (
              <p className="text-sm text-neutral-500">Songs you listen to will appear here.</p>
            ) : (
              <div className="divide-y divide-black/[0.06] rounded-xl border border-black/10 bg-white p-2 dark:divide-white/[0.06] dark:border-white/10 dark:bg-[#0d0d0d]">
                {historyTracks.map(({ entry, track }, idx) => (
                  <div key={`${entry.trackId}-${entry.playedAt}`}>
                    <TrackRow
                      index={idx}
                      track={track}
                      isActive={currentTrack?.id === track.id}
                      isPlaying={isPlaying}
                      isFavorite={library.favorites.includes(track.id)}
                      onPlay={(t) => onPlayTrack(t, historyTracks.map((x) => x.track))}
                      onToggleFavorite={onToggleFavorite}
                      onAddToPlaylist={onAddToPlaylist}
                      onArtistClick={onArtistClick}
                      onAttachAudio={onAttachAudio}
                    />
                    <div className="px-14 pb-1.5 font-mono text-[10px] text-neutral-500">
                      Listened {formatTime(entry.secondsListened)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
