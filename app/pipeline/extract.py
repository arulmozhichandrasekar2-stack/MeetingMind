
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.genai import types, errors
import os
import time
import random

from app.schemas.extraction import MeetingSummary

load_dotenv(Path(__file__).resolve().parents[2] / ".env")
client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])

RETRYABLE_STATUS_CODES = {429, 500, 503}


def _call_gemini_with_retry(
    prompt: str,
    max_retries: int = 4,
    base_delay: float = 2.0
):
    last_exception = None

    for attempt in range(max_retries):
        try:
            return client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=MeetingSummary,
                ),
            )
        except errors.APIError as e:
            status_code = getattr(e, "code", None)
            last_exception = e

            if status_code not in RETRYABLE_STATUS_CODES:
                raise

            if attempt == max_retries - 1:
                break

            delay = base_delay * (2 ** attempt) + random.uniform(0, 1)
            print(
                f"[retry] Gemini returned {status_code}; "
                f"retrying in {delay:.1f}s"
            )
            time.sleep(delay)

    raise RuntimeError(
        f"Gemini call failed after {max_retries} attempts."
    ) from last_exception


def _language_instruction(language: str | None) -> str:
    if language:
        return (
            f"The detected transcript language is '{language}'. "
            "Write every human-readable output value in this language. "
            "Do not translate the transcript into English."
        )

    return (
        "Identify the dominant language of the transcript and write "
        "every human-readable output value in that same language. "
        "Do not translate into English."
    )


SUMMARY_PROMPT = """\
You are analyzing a meeting transcript.

LANGUAGE RULE:
{language_instruction}

Produce:

1. One concise summary paragraph.
2. Concrete decisions actually made.
3. Action items with task, assignee and deadline.
   Include assignee or deadline only when explicitly stated.
   Do not invent action items.
4. Agenda status: covered, partially covered, or not covered.
   Include brief supporting evidence.
   Leave evidence empty if not covered.
   If no agenda was provided, return an empty list.

IMPORTANT:
- Keep all human-readable content in the transcript language.
- Preserve names, technical terms and factual details.
- Keep JSON property names and required enum values unchanged.
- Preserve the original agenda item wording in agenda_item.

Agenda:
{agenda}

Transcript:
{transcript}
"""

MAX_WORDS_PER_CHUNK = 4500
CHUNK_OVERLAP_WORDS = 200


REDUCE_PROMPT = """\
You are consolidating notes from a long meeting processed in {n} parts.

LANGUAGE RULE:
{language_instruction}

Merge the partial results into:

1. One concise overall summary.
2. A deduplicated list of decisions.
3. A deduplicated list of action items.
4. Agenda status based on evidence from all parts.

IMPORTANT:
- Keep all human-readable output in the transcript language.
- Do not translate into English.
- Preserve names and technical terms.
- Keep JSON property names and required enum values unchanged.
- Do not invent facts, assignees or deadlines.
- Preserve original agenda item wording.

Agenda:
{agenda}

Partial extractions:
{partial_notes}
"""


def _format_agenda(agenda_items: list[str] | None) -> str:
    if not agenda_items:
        return "(none provided)"

    return "\n".join(
        f"{i + 1}. {item}"
        for i, item in enumerate(agenda_items)
    )


def _chunk_transcript(
    transcript: str,
    max_words: int = MAX_WORDS_PER_CHUNK,
    overlap_words: int = CHUNK_OVERLAP_WORDS
) -> list[str]:

    words = transcript.split()

    if len(words) <= max_words:
        return [transcript]

    chunks = []
    start = 0

    while start < len(words):
        end = start + max_words
        chunks.append(" ".join(words[start:end]))

        if end >= len(words):
            break

        start = end - overlap_words

    return chunks


def _reduce_chunks(
    agenda_items: list[str] | None,
    chunk_results: list[MeetingSummary],
    language: str | None = None
) -> MeetingSummary:

    partial_notes = "\n\n".join(
        f"--- Part {i + 1} ---\n"
        f"Summary: {r.summary}\n"
        f"Decisions: {[d.model_dump() for d in r.decisions]}\n"
        f"Action items: {[a.model_dump() for a in r.action_items]}"
        for i, r in enumerate(chunk_results)
    )

    prompt = REDUCE_PROMPT.format(
        n=len(chunk_results),
        language_instruction=_language_instruction(language),
        agenda=_format_agenda(agenda_items),
        partial_notes=partial_notes,
    )

    response = _call_gemini_with_retry(prompt)

    return MeetingSummary.model_validate_json(response.text)


def extract_meeting_summary(
    transcript: str,
    agenda_items: list[str] | None = None,
    language: str | None = None
) -> MeetingSummary:

    chunks = _chunk_transcript(transcript)

    language_instruction = _language_instruction(language)

    if len(chunks) == 1:
        prompt = SUMMARY_PROMPT.format(
            language_instruction=language_instruction,
            agenda=_format_agenda(agenda_items),
            transcript=chunks[0]
        )

        response = _call_gemini_with_retry(prompt)

        return MeetingSummary.model_validate_json(response.text)

    chunk_results = []

    for chunk in chunks:
        prompt = SUMMARY_PROMPT.format(
            language_instruction=language_instruction,
            agenda="(none provided)",
            transcript=chunk
        )

        response = _call_gemini_with_retry(prompt)

        chunk_results.append(
            MeetingSummary.model_validate_json(response.text)
        )

    return _reduce_chunks(
        agenda_items,
        chunk_results,
        language=language
    )


if __name__ == "__main__":
    sample_transcript = "PASTE A REAL CLEANED TRANSCRIPT HERE"

    result = extract_meeting_summary(sample_transcript)

    print(result.model_dump_json(indent=2))
