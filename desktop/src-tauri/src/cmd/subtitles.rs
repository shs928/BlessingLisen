use super::files::strip_verbatim_prefix;
use crate::error::CommandResult;
use crate::ffmpeg::{get_local_time, get_vibe_temp_folder, random_string, recording_ffmpeg_path};
use eyre::{bail, eyre, Context, Result};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

struct TempFileGuard(PathBuf);

impl Drop for TempFileGuard {
    fn drop(&mut self) {
        let _ = std::fs::remove_file(&self.0);
    }
}

/// Escape a subtitle file path for FFmpeg's `ass`/`subtitles` libass filter argument.
/// On Windows, drive colons (`C:`) and backslashes must be escaped so FFmpeg doesn't treat them
/// as filter option separators.
fn escape_ffmpeg_filter_path(path: &Path) -> String {
    let cleaned = strip_verbatim_prefix(path.to_path_buf());
    cleaned
        .to_string_lossy()
        .replace('\\', "/")
        .replace(':', "\\:")
        .replace('\'', "\\'")
        .replace('[', "\\[")
        .replace(']', "\\]")
}

fn validate_subtitle_ext(ext: &str) -> Result<&'static str> {
    match ext.trim().trim_start_matches('.').to_ascii_lowercase().as_str() {
        "ass" => Ok("ass"),
        "srt" => Ok("srt"),
        other => Err(eyre!("Unsupported subtitle extension: {other}")),
    }
}

fn build_embed_args(
    video_path: &Path,
    subtitle_path: &Path,
    subtitle_ext: &str,
    output_path: &Path,
    mode: &str,
) -> Result<Vec<String>> {
    let video = video_path.to_string_lossy().to_string();
    let sub = subtitle_path.to_string_lossy().to_string();
    let output = output_path.to_string_lossy().to_string();

    let mut args: Vec<String> = vec![
        "-hide_banner".into(),
        "-nostdin".into(),
        "-y".into(),
        "-loglevel".into(),
        "error".into(),
        "-i".into(),
        video,
    ];

    match mode {
        "soft" => {
            let output_ext = output_path
                .extension()
                .and_then(|e| e.to_str())
                .map(str::to_ascii_lowercase)
                .unwrap_or_default();
            let sub_codec = if output_ext == "mp4" || output_ext == "mov" || output_ext == "m4v" {
                "mov_text"
            } else if subtitle_ext == "ass" {
                "ass"
            } else {
                "srt"
            };
            args.extend([
                "-i".into(),
                sub,
                "-map".into(),
                "0:v".into(),
                "-map".into(),
                "0:a?".into(),
                "-map".into(),
                "1:0".into(),
                "-c:v".into(),
                "copy".into(),
                "-c:a".into(),
                "copy".into(),
                "-c:s".into(),
                sub_codec.into(),
                output,
            ]);
        }
        "hard" => {
            let escaped = escape_ffmpeg_filter_path(subtitle_path);
            let filter = if subtitle_ext == "ass" {
                format!("ass='{escaped}'")
            } else {
                format!("subtitles='{escaped}'")
            };
            args.extend([
                "-vf".into(),
                filter,
                "-c:v".into(),
                "libx264".into(),
                "-preset".into(),
                "fast".into(),
                "-crf".into(),
                "20".into(),
                "-c:a".into(),
                "copy".into(),
                "-movflags".into(),
                "+faststart".into(),
                output,
            ]);
        }
        other => bail!("Unsupported subtitle embed mode: {other}"),
    }

    Ok(args)
}

#[tauri::command]
pub async fn export_video_with_subtitles(
    app_handle: tauri::AppHandle,
    video_path: String,
    subtitle_content: String,
    subtitle_ext: String,
    output_path: String,
    mode: String,
) -> CommandResult<String> {
    let ffmpeg = recording_ffmpeg_path(&app_handle)
        .map(strip_verbatim_prefix)
        .ok_or_else(|| eyre!("FFmpeg was not found. Reinstall the app or install FFmpeg on PATH."))?;
    let sub_ext = validate_subtitle_ext(&subtitle_ext)?;
    let video = strip_verbatim_prefix(PathBuf::from(&video_path));
    if !video.is_file() {
        return Err(eyre!("Source video file does not exist: {video_path}").into());
    }
    let output = strip_verbatim_prefix(PathBuf::from(&output_path));
    if output.as_os_str().is_empty() {
        return Err(eyre!("Output path is empty").into());
    }

    let temp_sub = strip_verbatim_prefix(
        get_vibe_temp_folder().join(format!("sub-{}-{}.{}", get_local_time(), random_string(8), sub_ext)),
    );
    std::fs::write(&temp_sub, subtitle_content.as_bytes()).context("Failed to write temporary subtitle file")?;
    let args = build_embed_args(&video, &temp_sub, sub_ext, &output, &mode)?;

    tokio::task::spawn_blocking(move || -> Result<()> {
        let _guard = TempFileGuard(temp_sub);
        let mut cmd = Command::new(&ffmpeg);
        cmd.args(&args)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::piped());
        #[cfg(windows)]
        cmd.creation_flags(CREATE_NO_WINDOW);

        let result = cmd.output().context("Failed to launch FFmpeg")?;
        if !result.status.success() {
            let stderr = String::from_utf8_lossy(&result.stderr).trim().to_string();
            bail!("FFmpeg subtitle export failed ({}): {}", result.status, stderr);
        }
        if !output.exists() {
            bail!("FFmpeg finished without creating the output video");
        }
        Ok(())
    })
    .await
    .map_err(|err| eyre!("Subtitle export worker failed: {err}"))??;

    Ok(output_path)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn escapes_windows_and_unix_paths_for_ffmpeg_filters() {
        assert_eq!(
            escape_ffmpeg_filter_path(Path::new(r"C:\Users\demo\it's [1]\sub.ass")),
            r"C\:/Users/demo/it\'s \[1\]/sub.ass"
        );
        #[cfg(windows)]
        assert_eq!(
            escape_ffmpeg_filter_path(Path::new(r"\\?\C:\Users\demo\sub.ass")),
            r"C\:/Users/demo/sub.ass"
        );
        assert_eq!(escape_ffmpeg_filter_path(Path::new("/tmp/vibe/sub.srt")), "/tmp/vibe/sub.srt");
    }

    #[test]
    fn builds_soft_and_hard_subtitle_commands() {
        let soft_mp4 = build_embed_args(
            Path::new("/a/video.mp4"),
            Path::new("/tmp/s.srt"),
            "srt",
            Path::new("/a/out.mp4"),
            "soft",
        )
        .unwrap();
        assert!(soft_mp4.contains(&"mov_text".to_string()));
        assert!(soft_mp4.contains(&"copy".to_string()));

        let soft_mkv = build_embed_args(
            Path::new("/a/video.mp4"),
            Path::new("/tmp/s.ass"),
            "ass",
            Path::new("/a/out.mkv"),
            "soft",
        )
        .unwrap();
        assert!(soft_mkv.contains(&"ass".to_string()));

        let hard = build_embed_args(
            Path::new("/a/video.mp4"),
            Path::new("/tmp/s.ass"),
            "ass",
            Path::new("/a/out.mp4"),
            "hard",
        )
        .unwrap();
        assert!(hard.contains(&"ass='/tmp/s.ass'".to_string()));
        assert!(hard.contains(&"libx264".to_string()));
    }

    #[test]
    fn rejects_invalid_mode_and_extension() {
        assert!(validate_subtitle_ext("ass").is_ok());
        assert!(validate_subtitle_ext(".SRT").is_ok());
        assert!(validate_subtitle_ext("exe").is_err());
        assert!(build_embed_args(Path::new("v.mp4"), Path::new("s.srt"), "srt", Path::new("o.mp4"), "bogus").is_err());
    }
}
