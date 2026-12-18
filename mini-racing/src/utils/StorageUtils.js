/**
 * Penyimpanan lokal (LocalStorage) dengan pengaman:
 * kalau storage diblokir / penuh, game tetap jalan tanpa error.
 */

const NAMESPACE = 'miniracing.fantasyrush.v1';

function readStore() {
  try {
    const raw = window.localStorage.getItem(NAMESPACE);
    return raw ? JSON.parse(raw) : {};
  } catch (error) {
    console.warn('[Storage] tidak bisa membaca localStorage', error);
    return {};
  }
}

function writeStore(data) {
  try {
    window.localStorage.setItem(NAMESPACE, JSON.stringify(data));
    return true;
  } catch (error) {
    console.warn('[Storage] tidak bisa menyimpan localStorage', error);
    return false;
  }
}

export function getValue(key, fallback = null) {
  const store = readStore();
  return key in store ? store[key] : fallback;
}

export function setValue(key, value) {
  const store = readStore();
  store[key] = value;
  return writeStore(store);
}

export function getBestLap(trackId) {
  const best = getValue(`bestLap.${trackId}`, null);
  return typeof best === 'number' && best > 0 ? best : null;
}

/** Simpan hanya kalau lebih cepat. Mengembalikan true jika rekor baru. */
export function setBestLap(trackId, seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return false;
  const current = getBestLap(trackId);
  if (current !== null && current <= seconds) return false;
  setValue(`bestLap.${trackId}`, seconds);
  return true;
}
