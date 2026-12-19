
import logging
from pathlib import Path

from app.db.session import session_scope
from app.db.models import Meeting
from app.db.crud import (
    save_transcript,
    save_summary,
    save_action_items,
)

logger = logging.getLogger(__name__)


def _update_progress(meeting_id, status, progress, error=None):
    with session_scope() as session:
        meeting = session.query(Meeting).filter(
            Meeting.id == meeting_id
        ).first()

        if meeting is None:
            raise ValueError(f"Meeting {meeting_id} not found")

        meeting.processing_status = status
        meeting.processing_progress = progress
        meeting.processing_error = error



def _whisper_fallback_turns(segments):
    return [
        {
            "start": float(segment["start"]),
            "end": float(segment["end"]),
            "speaker": "Unknown",
            "text": segment["text"].strip(),
        }
        for segment in segments
        if segment.get("text", "").strip()
    ]


def _map_speakers_to_whisper_segments(whisper_segments, diarization_segments):
    turns = []

    for segment in whisper_segments:
        start = float(segment["start"])
        end = float(segment["end"])

        best_overlap = 0.0
        best_speaker = "Unknown"

        for diar in diarization_segments:
            overlap = max(
                0.0,
                min(end, float(diar["end"])) -
                max(start, float(diar["start"]))
            )

            if overlap > best_overlap:
                best_overlap = overlap
                best_speaker = diar.get("speaker") or "Unknown"

        turns.append({
            "start": start,
            "end": end,
            "speaker": best_speaker,
            "text": segment.get("text", "").strip(),
        })

    return [turn for turn in turns if turn["text"]]


def process_meeting_background(
    meeting_id: int,
    audio_path: str,
    agenda_text: str = "",
    model_size: str = "small",
    language: str | None = None,
):
    processed_path = None

    try:
        from app.pipeline.preprocess import preprocess_audio
        from app.pipeline.transcribe import transcribe_audio
        from app.pipeline.align import align
        from app.pipeline.diarize import diarize
        from app.pipeline.merge import merge_transcript_with_speakers
        from app.pipeline.clean import clean_turns
        from app.pipeline.extract import extract_meeting_summary

        _update_progress(meeting_id, "processing", 5)

        # 1. Preprocess audio
        processed_path = preprocess_audio(audio_path)
        _update_progress(meeting_id, "processing", 20)

        # 2. Transcribe and detect language automatically
        whisper_segments, detected_language = transcribe_audio(
            processed_path,
            model_size=model_size,
            language=language or None,
        )

        if not whisper_segments:
            raise ValueError("No speech was detected in the audio.")

        detected_language = detected_language or language or "en"

        _update_progress(meeting_id, "processing", 40)

              # 3. Skip alignment to improve processing speed
        aligned_segments = []
        alignment_success = False

        _update_progress(meeting_id, "processing", 55)
        
        # 4. Speaker diarization
        diarization_segments = []

        try:
            logger.warning("Speaker diarization temporarily skipped to allow transcript processing.")
        except Exception as diarization_error:
            logger.warning(
                "Diarization failed for meeting %s: %s",
                meeting_id,
                diarization_error,
            )

        _update_progress(meeting_id, "processing", 70)

        # 5. Merge transcript and speaker information

        if alignment_success:
            turns = merge_transcript_with_speakers(
                aligned_segments,
                diarization_segments,
            )

            if not turns:
                turns = _map_speakers_to_whisper_segments(
                    whisper_segments,
                    diarization_segments,
                )
        else:
            turns = _map_speakers_to_whisper_segments(
                whisper_segments,
                diarization_segments,
            )

        if not turns:
            turns = _whisper_fallback_turns(whisper_segments)

        for turn in turns:
            if not turn.get("speaker"):
                turn["speaker"] = "Unknown"

        cleaned_turns = clean_turns(turns)

        raw_text = "\n".join(
            f"Speaker {turn.get('speaker') or 'Unknown'}: "
            f"{turn.get('text', '')}"
            for turn in turns
        )

        cleaned_text = "\n".join(
            f"Speaker {turn.get('speaker') or 'Unknown'}: "
            f"{turn.get('text', '')}"
            for turn in cleaned_turns
        )

        if not cleaned_text.strip():
            raise ValueError("Transcript is empty after cleaning.")

        _update_progress(meeting_id, "processing", 80)

        # 6. Extract agenda items
        agenda_items = [
            line.strip()
            for line in (agenda_text or "").splitlines()
            if line.strip()
        ]

        # 7. Generate same-language meeting summary
        result = extract_meeting_summary(
            cleaned_text,
            agenda_items=agenda_items or None,
            language=detected_language,
        )

        _update_progress(meeting_id, "processing", 92)

        # 8. Save all results and mark meeting completed
        duration = max(
            (float(segment["end"]) for segment in whisper_segments),
            default=0.0,
        )

        with session_scope() as session:
            meeting = session.query(Meeting).filter(
                Meeting.id == meeting_id
            ).first()

            if meeting is None:
                raise ValueError(f"Meeting {meeting_id} not found")

            save_transcript(
                session,
                meeting_id,
                raw_text=raw_text,
                cleaned_text=cleaned_text,
                language=detected_language,
            )

            save_summary(
                session,
                meeting_id,
                summary_text=result.summary,
                decisions=[
                    item.model_dump(mode="json")
                    for item in result.decisions
                ],
                agenda_status=[
                    item.model_dump(mode="json")
                    for item in result.agenda_status
                ],
            )

            save_action_items(
                session,
                meeting_id,
                [
                    item.model_dump(mode="json")
                    for item in result.action_items
                ],
            )

            meeting.duration_seconds = duration
            meeting.processing_status = "completed"
            meeting.processing_progress = 100
            meeting.processing_error = None

        logger.info("Meeting %s processed successfully", meeting_id)

    except Exception as error:
        logger.exception("Meeting %s processing failed", meeting_id)

        try:
            _update_progress(
                meeting_id,
                "failed",
                0,
                error=str(error)[:2000],
            )
        except Exception:
            logger.exception(
                "Could not update failed status for meeting %s",
                meeting_id,
            )

    finally:
        # Remove only the generated preprocessed file.
        if processed_path:
            try:
                generated = Path(processed_path).resolve()
                original = Path(audio_path).resolve()

                if generated != original and generated.exists():
                    generated.unlink()

            except Exception:
                logger.warning(
                    "Could not remove temporary audio file: %s",
                    processed_path,
                )

