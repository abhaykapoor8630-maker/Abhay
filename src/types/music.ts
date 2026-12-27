export type Language =
  | 'Hindi'
  | 'English'
  | 'Punjabi'
  | 'Haryanvi'
  | 'Bollywood'
  | 'Hollywood'
  | 'International';

export type Genre =
  | 'Pop'
  | 'Hip-Hop'
  | 'Rap'
  | 'Romantic'
  | 'Sad'
  | 'Classical'
  | 'Rock'
  | 'EDM'
  | 'Lo-Fi'
  | 'Party'
  | 'Trending'
  | 'Devotional';

export type ArtistRegion = 'Indian' | 'International';

export type NavView = 'home' | 'search' | 'reels' | 'library' | 'profile';

export type RepeatMode = 'off' | 'all' | 'one';

export type GrooveStyle =
  | 'bollywood'
  | 'bhangra'
  | 'haryanvi'
  | 'trap'
  | 'pop'
  | 'lofi'
  | 'rock'
  | 'edm'
  | 'classical'
  | 'devotional'
  | 'ballad'
  | 'rnb';

export type ScaleType =
  | 'major'
  | 'minor'
  | 'dorian'
  | 'phrygian'
  | 'pentatonic'
  | 'harmonicMinor'
  | 'ragaYaman';

export type LeadInstrument =
  | 'flute'
  | 'sitar'
  | 'piano'
  | 'synth'
  | 'guitar'
  | 'brass'
  | 'bells'
  | 'pluck'
  | 'strings';

export interface SongSection {
  label: string;
  startSec: number;
  endSec: number;
  energy: number;
  lyric: string;
}

export interface SynthProfile {
  rootMidi: number;
  scale: ScaleType;
  bpm: number;
  groove: GrooveStyle;
  lead: LeadInstrument;
  chordProgression: number[];
  padWarmth: number;
  hasBass: boolean;
  hasArp: boolean;
  hasVinyl: boolean;
  sections: SongSection[];
}

export interface Artist {
  id: string;
  name: string;
  region: ArtistRegion;
  origin: string;
  primaryLanguage: Language;
  genres: Genre[];
  monthlyListeners: string;
  bio: string;
  accentFrom: string;
  accentTo: string;
  imageUrl?: string;
  initials: string;
  styleTag: string;
}

export interface Movie {
  id: string;
  title: string;
  year: number;
  director: string;
  composer: string;
  genreLabel: string;
  tagline: string;
  posterImage?: string;
  posterScale?: number;
  posterMotif: 'arch' | 'vinyl' | 'noir' | 'waves' | 'prism' | 'horizon';
  songIds: string[];
  catalogIndex: string;
}

export type AudioSourceType = 'synth' | 'stream' | 'local' | 'unavailable';

export type TrackAudioStatus = 'ready' | 'resolving' | 'unavailable';

export interface Track {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  singers?: string;
  movieId?: string;
  movieName?: string;
  composer?: string;
  album: string;
  year: number;
  durationSec: number;
  language: Language;
  genre: Genre;
  secondaryGenres?: Genre[];
  plays: number;
  likes: number;
  isTrending?: boolean;
  isNewRelease?: boolean;
  isBollywood2022?: boolean;
  coverImage?: string;
  coverPalette: [string, string, string];
  coverMotif: 'waves' | 'vinyl' | 'prism' | 'orbits' | 'bars' | 'horizon';
  audioType: AudioSourceType;
  audioStatus?: TrackAudioStatus;
  streamUrl?: string;
  licenseLabel?: string;
  synth?: SynthProfile;
  moodLine: string;
  externalAttribution?: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  accentFrom: string;
  accentTo: string;
  createdAt: number;
  isSystem?: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  bio: string;
  preferredLanguages: Language[];
  createdAt: number;
}

export interface UserSession {
  userId: string;
  name: string;
  email: string;
  bio: string;
  preferredLanguages: Language[];
  isGuest: boolean;
}

export interface HistoryEntry {
  trackId: string;
  playedAt: number;
  secondsListened: number;
}

export interface LibraryState {
  favorites: string[];
  liked: string[];
  disliked: string[];
  followedArtists: string[];
  playlists: Playlist[];
  history: HistoryEntry[];
  totalListeningSec: number;
}
