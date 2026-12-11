//! Containers Symphonia has no decoder for, recognised by their first bytes.
//!
//! Without this the probe can lock onto something else in the file (a WavPack
//! block embeds the original `RIFF…WAVE` header) and play compressed data as
//! PCM: static, at full scale in bit-perfect mode, where volume is locked.
//! The magic bytes are authoritative; the file suffix or content type is not
//! (a server may transcode a `.wv` into FLAC under the same suffix).
//!
//! The message must not contain "format probe failed" or "end of stream":
//! `source_build` retries those from a full download, which cannot help here.

use std::io::{Read, Seek, SeekFrom};
use std::sync::{Arc, Mutex};

use symphonia::core::io::MediaSource;

/// Longest magic checked.
const HEAD_LEN: usize = 4;

/// Name of the unsupported format `head` starts with, if any.
pub(crate) fn unsupported_format_name(head: &[u8]) -> Option<&'static str> {
    match head.get(..HEAD_LEN)? {
        b"wvpk" => Some("WavPack (.wv)"),
        b"DSD " => Some("DSD (.dsf)"),
        b"FRM8" => Some("DSD (.dff)"),
        b"MAC " => Some("Monkey's Audio (.ape)"),
        b"TTA1" => Some("True Audio (.tta)"),
        b"ajkg" => Some("Shorten (.shn)"),
        _ => None,
    }
}

/// The error for [`unsupported_format_name`], as shown to the user.
pub(crate) fn unsupported_format_error(name: &str) -> String {
    format!("unsupported audio format: {name} cannot be decoded by this player")
}

/// Shared first bytes of a stream, filled in by [`HeadCapture`].
pub(crate) type SharedHead = Arc<Mutex<Vec<u8>>>;

/// [`MediaSource`] wrapper that remembers the first bytes read from offset 0.
pub(crate) struct HeadCapture {
    inner: Box<dyn MediaSource>,
    head: SharedHead,
    pos: u64,
}

impl HeadCapture {
    pub(crate) fn wrap(inner: Box<dyn MediaSource>) -> (Box<dyn MediaSource>, SharedHead) {
        let head: SharedHead = Arc::new(Mutex::new(Vec::with_capacity(HEAD_LEN)));
        let source = Self { inner, head: head.clone(), pos: 0 };
        (Box::new(source), head)
    }
}

impl Read for HeadCapture {
    fn read(&mut self, buf: &mut [u8]) -> std::io::Result<usize> {
        let n = self.inner.read(buf)?;
        if n > 0 && self.pos < HEAD_LEN as u64 {
            if let Ok(mut head) = self.head.lock() {
                // Only the bytes that continue what is already captured.
                if head.len() as u64 == self.pos {
                    let take = n.min(HEAD_LEN - head.len());
                    head.extend_from_slice(&buf[..take]);
                }
            }
        }
        self.pos += n as u64;
        Ok(n)
    }
}

impl Seek for HeadCapture {
    fn seek(&mut self, pos: SeekFrom) -> std::io::Result<u64> {
        let new = self.inner.seek(pos)?;
        self.pos = new;
        Ok(new)
    }
}

impl MediaSource for HeadCapture {
    fn is_seekable(&self) -> bool {
        self.inner.is_seekable()
    }
    fn byte_len(&self) -> Option<u64> {
        self.inner.byte_len()
    }
}

/// Unsupported-format error for the bytes captured so far, if they match one.
pub(crate) fn captured_unsupported_error(head: &SharedHead) -> Option<String> {
    let head = head.lock().ok()?;
    unsupported_format_name(&head).map(unsupported_format_error)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Cursor;

    struct Mem(Cursor<Vec<u8>>);
    impl Read for Mem {
        fn read(&mut self, b: &mut [u8]) -> std::io::Result<usize> { self.0.read(b) }
    }
    impl Seek for Mem {
        fn seek(&mut self, p: SeekFrom) -> std::io::Result<u64> { self.0.seek(p) }
    }
    impl MediaSource for Mem {
        fn is_seekable(&self) -> bool { true }
        fn byte_len(&self) -> Option<u64> { None }
    }

    #[test]
    fn names_each_unsupported_magic() {
        for (magic, name) in [
            (&b"wvpk"[..], "WavPack"), (b"DSD ", "DSD (.dsf)"), (b"FRM8", "DSD (.dff)"),
            (b"MAC ", "Monkey"), (b"TTA1", "True Audio"), (b"ajkg", "Shorten"),
        ] {
            assert!(unsupported_format_name(magic).unwrap().contains(name));
        }
    }

    #[test]
    fn supported_and_short_input_pass() {
        assert!(unsupported_format_name(b"fLaC").is_none());
        assert!(unsupported_format_name(b"RIFF").is_none());
        assert!(unsupported_format_name(b"FORM").is_none());
        assert!(unsupported_format_name(b"wv").is_none());
        assert!(unsupported_format_name(b"").is_none());
    }

    #[test]
    fn error_text_is_not_treated_as_a_retryable_probe_failure() {
        let msg = unsupported_format_error("WavPack (.wv)");
        assert!(!msg.contains("format probe failed"));
        assert!(!msg.contains("end of stream"));
    }

    #[test]
    fn capture_sees_magic_split_over_small_reads() {
        let (mut src, head) = HeadCapture::wrap(Box::new(Mem(Cursor::new(b"wvpk....".to_vec()))));
        let mut b = [0u8; 2];
        src.read_exact(&mut b).unwrap();
        assert!(captured_unsupported_error(&head).is_none());
        src.read_exact(&mut b).unwrap();
        assert!(captured_unsupported_error(&head).unwrap().contains("WavPack"));
    }

    #[test]
    fn capture_ignores_reads_that_do_not_start_at_zero() {
        let (mut src, head) = HeadCapture::wrap(Box::new(Mem(Cursor::new(b"xxxxwvpk".to_vec()))));
        src.seek(SeekFrom::Start(4)).unwrap();
        let mut b = [0u8; 4];
        src.read_exact(&mut b).unwrap();
        assert!(captured_unsupported_error(&head).is_none());
    }

    /// A WavPack block embeds the original WAVE header; the player must refuse
    /// it instead of playing the compressed blocks as PCM.
    #[test]
    fn wavpack_with_embedded_riff_header_is_refused() {
        let mut data = b"wvpk".to_vec();
        data.extend_from_slice(&[0u8; 28]);
        data.extend_from_slice(b"RIFF\x24\x00\x00\x00WAVEfmt ");
        for hint in [Some("wv"), None] {
            let err = crate::decode::SizedDecoder::new(data.clone(), hint, true).err().unwrap();
            assert!(err.contains("WavPack"), "{err}");
        }
    }
}
