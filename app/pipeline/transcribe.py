
from faster_whisper import WhisperModel
import argparse
from functools import lru_cache


@lru_cache(maxsize=2)
def load_whisper_model(model_size: str):
    print(f"Loading Whisper model: {model_size}")

    model = WhisperModel(
        model_size,
        device="cpu",
        compute_type="int8"
    )

    print("Whisper model loaded successfully.")
    return model


def transcribe_audio(
    audio_path: str,
    model_size: str = "small",
    language: str = None
):
    """
    Transcribe audio using cached faster-whisper model.
    Returns transcript segments and detected language.
    """

    model = load_whisper_model(model_size)

    segments, info = model.transcribe(
        audio_path,
        beam_size=1,
        word_timestamps=False,
        language=language
    )

    print(
        f"Detected language '{info.language}' "
        f"with probability {info.language_probability:.2f}"
    )

    results = []

    for segment in segments:
        print(
            f"[{segment.start:.2f}s -> "
            f"{segment.end:.2f}s] {segment.text}"
        )

        results.append({
            "start": segment.start,
            "end": segment.end,
            "text": segment.text
        })

    return results, info.language


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Transcribe an audio file using faster-whisper"
    )

    parser.add_argument(
        "audio_path",
        help="Path to the audio file to transcribe"
    )

    args = parser.parse_args()
    transcribe_audio(args.audio_path)

