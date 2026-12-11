/**
 * Containers the audio engine cannot decode (no Symphonia decoder), so the live
 * stream must be transcoded by the server. Keep in sync with Rust
 * `psysonic-audio/src/decode/unsupported.rs`, which refuses these by magic bytes.
 */
const UNDECODABLE_SUFFIXES = new Set(['wv', 'wavpack', 'dsf', 'dff', 'ape', 'tta', 'shn']);

export function isUndecodableSuffix(suffix?: string | null): boolean {
  return !!suffix && UNDECODABLE_SUFFIXES.has(suffix.trim().toLowerCase());
}
