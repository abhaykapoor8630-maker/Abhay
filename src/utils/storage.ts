import { INITIAL_PLAYLISTS } from '../data/catalog';
import { LibraryState, UserAccount, UserSession } from '../types/music';

const STORAGE_KEYS = {
  accounts: 'sonora_accounts_v1',
  session: 'sonora_session_v1',
  libraryPrefix: 'sonora_library_v1_',
  theme: 'sonora_theme_v1',
};

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatCompactCount(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function defaultLibraryState(): LibraryState {
  return {
    favorites: [
      'trk-baarishein-raat',
      'trk-midnight-chandigarh',
      'trk-prism-pulse',
      'trk-velvet-chai',
    ],
    liked: [
      'trk-baarishein-raat',
      'trk-midnight-chandigarh',
      'trk-prism-pulse',
    ],
    disliked: [],
    followedArtists: ['arijit-singh', 'shreya-ghoshal', 'diljit-dosanjh'],
    playlists: INITIAL_PLAYLISTS,
    history: [
      { trackId: 'trk-baarishein-raat', playedAt: Date.now() - 3600 * 1000, secondsListened: 238 },
      { trackId: 'trk-midnight-chandigarh', playedAt: Date.now() - 7200 * 1000, secondsListened: 214 },
      { trackId: 'trk-prism-pulse', playedAt: Date.now() - 12000 * 1000, secondsListened: 226 },
    ],
    totalListeningSec: 678,
  };
}

export function loadLibrary(userKey: string): LibraryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.libraryPrefix + userKey);
    if (!raw) return defaultLibraryState();
    const parsed = JSON.parse(raw) as Partial<LibraryState>;
    return {
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      liked: Array.isArray(parsed.liked) ? parsed.liked : [],
      disliked: Array.isArray(parsed.disliked) ? parsed.disliked : [],
      followedArtists: Array.isArray(parsed.followedArtists) ? parsed.followedArtists : [],
      playlists: Array.isArray(parsed.playlists) && parsed.playlists.length > 0 ? parsed.playlists : INITIAL_PLAYLISTS,
      history: Array.isArray(parsed.history) ? parsed.history : [],
      totalListeningSec: typeof parsed.totalListeningSec === 'number' ? parsed.totalListeningSec : 0,
    };
  } catch {
    return defaultLibraryState();
  }
}

export function saveLibrary(userKey: string, lib: LibraryState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.libraryPrefix + userKey, JSON.stringify(lib));
  } catch {
    // Storage quota full — silently ignore
  }
}

export function loadTheme(): 'dark' | 'light' {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.theme);
    return stored === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  } catch {
    // Ignore
  }
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(password: string, salt: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const enc = new TextEncoder();
    const buf = await crypto.subtle.digest('SHA-256', enc.encode(`${salt}:${password}`));
    return bytesToHex(new Uint8Array(buf));
  }
  // Minimal deterministic fallback if subtle is unavailable
  let h = 5381;
  const input = `${salt}:${password}`;
  for (let i = 0; i < input.length; i++) {
    h = (h * 33) ^ input.charCodeAt(i);
  }
  return (h >>> 0).toString(16);
}

function generateSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return bytesToHex(arr);
  }
  return Math.random().toString(36).slice(2);
}

export function loadAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.accounts);
    return raw ? (JSON.parse(raw) as UserAccount[]) : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts: UserAccount[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
  } catch {
    // Ignore
  }
}

export function loadSession(): UserSession {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.session);
    if (raw) return JSON.parse(raw) as UserSession;
  } catch {
    // Ignore
  }
  return {
    userId: 'guest',
    name: 'Listener',
    email: '',
    bio: 'Exploring Indian and global sounds on Sonora.',
    preferredLanguages: ['Hindi', 'Punjabi', 'English'],
    isGuest: true,
  };
}

export function saveSession(session: UserSession): void {
  try {
    localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
  } catch {
    // Ignore
  }
}

export async function registerLocalAccount(
  name: string,
  email: string,
  password: string,
): Promise<{ ok: true; session: UserSession } | { ok: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim();
  if (!cleanName || cleanName.length < 2) {
    return { ok: false, error: 'Please enter your name.' };
  }
  if (!cleanEmail.includes('@')) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  const accounts = loadAccounts();
  if (accounts.some((a) => a.email === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists.' };
  }
  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const newAcc: UserAccount = {
    id: `usr_${Date.now().toString(36)}`,
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    salt,
    bio: 'Music lover curating playlists across languages.',
    preferredLanguages: ['Hindi', 'Punjabi', 'English'],
    createdAt: Date.now(),
  };
  saveAccounts([...accounts, newAcc]);
  const session: UserSession = {
    userId: newAcc.id,
    name: newAcc.name,
    email: newAcc.email,
    bio: newAcc.bio,
    preferredLanguages: newAcc.preferredLanguages,
    isGuest: false,
  };
  saveSession(session);
  return { ok: true, session };
}

export async function loginLocalAccount(
  email: string,
  password: string,
): Promise<{ ok: true; session: UserSession } | { ok: false; error: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const accounts = loadAccounts();
  const found = accounts.find((a) => a.email === cleanEmail);
  if (!found) {
    return { ok: false, error: 'No account found for that email.' };
  }
  const attempt = await hashPassword(password, found.salt);
  if (attempt !== found.passwordHash) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }
  const session: UserSession = {
    userId: found.id,
    name: found.name,
    email: found.email,
    bio: found.bio,
    preferredLanguages: found.preferredLanguages,
    isGuest: false,
  };
  saveSession(session);
  return { ok: true, session };
}
