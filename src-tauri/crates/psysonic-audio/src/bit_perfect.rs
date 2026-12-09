//! Bit-perfect output switch.
//!
//! "Native Hi-Res Playback" is the user-facing bit-perfect mode: the stream is
//! opened at the file's own sample rate. That only keeps the *rate* intact. On
//! its own it still multiplied every sample by the sink volume, the fixed
//! -1 dB [`MASTER_HEADROOM`](crate::helpers::MASTER_HEADROOM) and the
//! normalization gain, so the samples reaching the DAC were not the file's.
//!
//! This module owns the one flag that turns all of that off, and the single
//! function every sink-volume write goes through. Keeping it in one place means
//! a new volume call site cannot silently bring the attenuation back: it has to
//! pass through [`sink_gain`].

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;

static BIT_PERFECT: AtomicBool = AtomicBool::new(false);

/// Turn bit-perfect output on or off. Called when the setting changes and at
/// the start of every `audio_play`.
pub(crate) fn set_bit_perfect(on: bool) {
    BIT_PERFECT.store(on, Ordering::Relaxed);
}

/// Whether bit-perfect output is currently requested.
pub(crate) fn bit_perfect_active() -> bool {
    BIT_PERFECT.load(Ordering::Relaxed)
}

/// Final multiplier to write to a sink.
///
/// `linear` is the value the normal path computed (volume × normalization ×
/// headroom). In bit-perfect mode it is ignored and the sink stays at exactly
/// `1.0`; multiplying an `f32` sample by `1.0` returns it unchanged.
pub(crate) fn sink_gain(linear: f32) -> f32 {
    resolve_gain(bit_perfect_active(), linear)
}

/// Pure core of [`sink_gain`], so tests never have to flip the process-global
/// flag (other tests read it through `is_effect_active`).
fn resolve_gain(bit_perfect: bool, linear: f32) -> f32 {
    if bit_perfect {
        1.0
    } else {
        linear
    }
}

/// The EQ-enabled flag a newly built source should read.
///
/// In bit-perfect mode that is a private, always-off flag, so the EQ biquads
/// and pre-gain never touch the samples. The shared `eq_enabled` setting is left
/// alone and applies again as soon as bit-perfect is switched off.
pub(crate) fn eq_enabled_flag(bit_perfect: bool, shared: &Arc<AtomicBool>) -> Arc<AtomicBool> {
    if bit_perfect {
        Arc::new(AtomicBool::new(false))
    } else {
        Arc::clone(shared)
    }
}

/// Fade-in applied to a track that starts with a hard cut (no crossfade).
///
/// Normally a 5 ms micro-fade suppresses the click of a cold start. That scales
/// the opening samples, so bit-perfect starts at unity gain instead.
pub(crate) fn hard_cut_fade_in(bit_perfect: bool) -> Duration {
    if bit_perfect {
        Duration::ZERO
    } else {
        Duration::from_millis(5)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn off_passes_the_computed_value_through() {
        assert_eq!(resolve_gain(false, 0.42), 0.42);
        assert_eq!(resolve_gain(false, 0.0), 0.0);
    }

    #[test]
    fn on_forces_unity_whatever_the_slider_says() {
        assert_eq!(resolve_gain(true, 0.0), 1.0);
        assert_eq!(resolve_gain(true, 0.42), 1.0);
        assert_eq!(resolve_gain(true, 0.891_254), 1.0);
    }

    #[test]
    fn bit_perfect_eq_flag_is_private_and_off_even_when_the_setting_is_on() {
        let shared = Arc::new(AtomicBool::new(true));
        let flag = eq_enabled_flag(true, &shared);
        assert!(!flag.load(Ordering::Relaxed), "EQ must be off in bit-perfect");
        assert!(!Arc::ptr_eq(&flag, &shared), "must not alias the shared setting");
        // The user's EQ setting survives for when bit-perfect is turned off.
        assert!(shared.load(Ordering::Relaxed));
    }

    #[test]
    fn normal_mode_eq_flag_is_the_shared_setting() {
        let shared = Arc::new(AtomicBool::new(false));
        let flag = eq_enabled_flag(false, &shared);
        assert!(Arc::ptr_eq(&flag, &shared));
        shared.store(true, Ordering::Relaxed);
        assert!(flag.load(Ordering::Relaxed), "live EQ toggling must still work");
    }

    #[test]
    fn hard_cut_fade_in_is_zero_only_in_bit_perfect() {
        assert_eq!(hard_cut_fade_in(true), Duration::ZERO);
        assert_eq!(hard_cut_fade_in(false), Duration::from_millis(5));
    }

    #[test]
    fn unity_leaves_samples_bit_identical() {
        for s in [0.0_f32, -0.0, 1.0, -1.0, 0.123_456_79, -0.999_999_9, f32::MIN_POSITIVE] {
            assert_eq!((s * resolve_gain(true, 0.3)).to_bits(), s.to_bits());
        }
    }
}
