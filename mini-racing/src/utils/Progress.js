/**
 * Progress pemain: mobil & trek yang sedang dipilih.
 * Disimpan di localStorage lewat StorageUtils (aman kalau storage diblokir).
 */

import { CAR_STATS, DEFAULT_CAR, DEFAULT_TRACK, TRACKS } from '../config/gameConfig.js';
import { getValue, setValue } from './StorageUtils.js';

const KEY = 'progress';

const FALLBACK = { car: DEFAULT_CAR, track: DEFAULT_TRACK };

export function loadProgress() {
  const saved = getValue(KEY, null);
  const progress = { ...FALLBACK };

  if (saved && typeof saved === 'object') {
    if (saved.car && CAR_STATS[saved.car]) progress.car = saved.car;
    if (saved.track && TRACKS[saved.track]) progress.track = saved.track;
  }
  return progress;
}

export function saveProgress(patch) {
  const next = { ...loadProgress(), ...patch };
  setValue(KEY, next);
  return next;
}

export const CAR_IDS = Object.keys(CAR_STATS);
export const TRACK_IDS = Object.keys(TRACKS);
