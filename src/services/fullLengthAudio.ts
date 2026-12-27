import { Track } from '../types/music';

/** Minimum duration (seconds) required to consider a remote stream a full-length track, never a preview clip. */
export const MIN_FULL_LENGTH_SEC = 45;

/** Legacy cache key previously used for 30-second iTunes previews — purged automatically. */
const LEGACY_PREVIEW_CACHE_KEYS = [
  'sonora_itunes_preview_cache_v1',
];

const BLOCKED_PREVIEW_PATTERNS = [
  /itunes\.apple\.com/i,
  /audio-ssl\.itunes\.apple\.com/i,
  /mzstatic\.com/i,
  /p\.scdn\.co/i,
  /cdns-preview/i,
  /\/preview(\/|$|\?)/i,
  /preview[_-]?url/i,
];

export interface StreamVerificationResult {
  ok: boolean;
  durationSec?: number;
  reason?: string;
}

const verificationCache = new Map<string, StreamVerificationResult>();

export function purgeLegacyPreviewCache(): void {
  try {
    for (const key of LEGACY_PREVIEW_CACHE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}

export function isPreviewAudioUrl(url?: string): boolean {
  if (!url) return false;
  return BLOCKED_PREVIEW_PATTERNS.some((re) => re.test(url));
}

export function isTrackUnavailable(track: Track): boolean {
  if (track.audioType === 'unavailable') return true;
  if (track.audioStatus === 'unavailable') return true;
  if (track.audioType === 'synth') return !track.synth || track.durationSec < MIN_FULL_LENGTH_SEC;
  if (track.audioType === 'stream') {
    return !track.streamUrl || isPreviewAudioUrl(track.streamUrl);
  }
  if (track.audioType === 'local') {
    return !track.streamUrl;
  }
  return true;
}

export function getAudioSourceCaption(track: Track): string {
  if (isTrackUnavailable(track)) return 'Full-Length Unavailable';
  if (track.audioType === 'local') return 'Full Local Audio';
  if (track.audioType === 'stream') {
    return track.licenseLabel || 'Full-Length Stream';
  }
  if (track.audioType === 'synth') return 'Full Studio Audio';
  return 'Full-Length Unavailable';
}

/**
 * Verifies that a track points to a valid, non-preview, full-length audio source.
 * Remote stream URLs are probed with an audio metadata load (without forcing CORS)
 * and cached per session so short clips (<= 45s) or dead links are rejected cleanly.
 */
export async function verifyTrackPlaybackSource(track: Track): Promise<StreamVerificationResult> {
  if (track.audioType === 'unavailable') {
    return {
      ok: false,
      reason: `Full-length authorized playback is unavailable for “${track.title}”. Attach a licensed local audio file to play it.`,
    };
  }

  if (track.audioType === 'synth') {
    if (!track.synth || track.durationSec < MIN_FULL_LENGTH_SEC) {
      return { ok: false, reason: 'Studio audio profile is missing for this track.' };
    }
    return { ok: true, durationSec: track.durationSec };
  }

  if (!track.streamUrl) {
    return {
      ok: false,
      reason: `No authorized full-length stream is available for “${track.title}”.`,
    };
  }

  if (isPreviewAudioUrl(track.streamUrl)) {
    return {
      ok: false,
      reason: 'Preview-only audio sources are disabled. A full-length authorized source is required.',
    };
  }

  if (track.audioType === 'local') {
    return { ok: true, durationSec: track.durationSec };
  }

  // Remote full-length stream verification
  if (track.durationSec < MIN_FULL_LENGTH_SEC) {
    return {
      ok: false,
      reason: 'Rejected because this source is shorter than a full-length song.',
    };
  }

  const cached = verificationCache.get(track.streamUrl);
  if (cached) return cached;

  const result = await probeRemoteStreamDuration(track.streamUrl, 7000);
  if (result.ok) {
    verificationCache.set(track.streamUrl, result);
  }
  return result;
}

function probeRemoteStreamDuration(url: string, timeoutMs: number): Promise<StreamVerificationResult> {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.preload = 'metadata';
    let settled = false;

    const finish = (res: StreamVerificationResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      audio.removeEventListener('loadedmetadata', onMeta);
      audio.removeEventListener('error', onError);
      audio.src = '';
      resolve(res);
    };

    const onMeta = () => {
      const dur = audio.duration;
      if (!Number.isFinite(dur) || dur <= 0) {
        finish({ ok: false, reason: 'Could not verify track length from streaming source.' });
        return;
      }
      if (dur < MIN_FULL_LENGTH_SEC) {
        finish({
          ok: false,
          durationSec: Math.round(dur),
          reason: `Rejected short audio clip (${Math.round(dur)}s). Only full-length songs are supported.`,
        });
        return;
      }
      finish({ ok: true, durationSec: Math.round(dur) });
    };

    const onError = () => {
      finish({ ok: false, reason: 'Authorized streaming source is currently unreachable.' });
    };

    const timer = window.setTimeout(() => {
      // Timed-out metadata probe shouldn't permanently lock out valid slow streams —
      // let playerEngine verify real duration as soon as loadedmetadata fires.
      finish({ ok: true });
    }, timeoutMs);

    audio.addEventListener('loadedmetadata', onMeta);
    audio.addEventListener('error', onError);
    audio.src = url;
  });
}
