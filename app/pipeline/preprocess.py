
import subprocess
import shutil
from pathlib import Path
from typing import Optional


class PreprocessError(Exception):
    pass


def check_ffmpeg_installed() -> None:
    if shutil.which("ffmpeg") is None:
        raise PreprocessError(
            "FFmpeg not found on PATH. Install FFmpeg and verify with ffmpeg -version."
        )


def preprocess_audio(
    input_path: str,
    output_path: Optional[str] = None
) -> str:

    check_ffmpeg_installed()

    in_path = Path(input_path)

    if not in_path.exists():
        raise PreprocessError(f"Input file not found: {input_path}")

    if output_path is None:
        output_path = str(
            in_path.with_name(f"{in_path.stem}_16k_mono.wav")
        )

    cmd = [
        "ffmpeg",
        "-hide_banner",
        "-loglevel", "error",
        "-threads", "2",
        "-i", str(in_path),
        "-vn",
        "-ac", "1",
        "-ar", "16000",
        "-c:a", "pcm_s16le",
        "-y",
        output_path
    ]

    result = subprocess.run(
        cmd,
        capture_output=True,
        text=True
    )

    if result.returncode != 0:
        raise PreprocessError(
            f"FFmpeg failed:\n{result.stderr}"
        )

    return output_path


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(
        description="Preprocess audio for MeetingMind."
    )

    parser.add_argument("input", help="Path to raw audio file")
    parser.add_argument("-o", "--output", default=None)

    args = parser.parse_args()

    out = preprocess_audio(args.input, args.output)

    print(f"Preprocessed audio written to: {out}")
