
import json
import io
import csv
import uuid
from fastapi.responses import Response
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet
from xml.sax.saxutils import escape
import tempfile
import shutil
from pathlib import Path

from fastapi import FastAPI, HTTPException, UploadFile, File, Form, BackgroundTasks
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from app.api.analytics import router as analytics_router
from app.api.auth_routes import router as auth_router
from app.db.session import get_session, session_scope, get_engine
from app.db.session import Base
from app.db import models
from app.pipeline.background_processing import process_meeting_background
from app.db.models import ActionItem, AppSettings, Meeting
from app.db.crud import (
    create_meeting,
    save_transcript,
    save_summary,
    save_action_items,
    get_meeting_history,
    get_meeting_detail,
    delete_meeting,
    update_action_item_status,
)
Base.metadata.create_all(bind=get_engine())
print("Database tables created successfully.")
app = FastAPI(
    title="MeetingMind API",
    description="AI-powered Meeting Management System",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://meetingmind-frontend-w0yh.onrender.com",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analytics_router)
app.include_router(auth_router)

ALLOWED_EXTENSIONS = {
    ".wav", ".mp3", ".m4a", ".mp4", ".mpeg", ".ogg", ".flac", ".webm"
}


def parse_json(value):
    if not value:
        return None
    try:
        return json.loads(value)
    except (TypeError, json.JSONDecodeError):
        return value


def format_turns(turns):
    return "\n".join(
        f"Speaker {turn.get('speaker') or 'Unknown'}: {turn.get('text', '')}"
        for turn in turns
    )

@app.post("/api/meetings/upload")
async def upload_meeting(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    title: str = Form(""),
    agenda: str = Form(""),
    model_size: str = Form("small"),
    language: str = Form(""),
):
    extension = Path(file.filename or "").suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported audio file format.",
        )

    if model_size not in {"tiny", "base", "small", "medium", "large-v3"}:
        raise HTTPException(
            status_code=400,
            detail="Unsupported transcription model size.",
        )

    audio_dir = Path(__file__).resolve().parents[2] / "storage" / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)

    stored_filename = f"{uuid.uuid4().hex}{extension}"
    stored_path = audio_dir / stored_filename

    try:
        file_size = 0

        with stored_path.open("wb") as destination:
            while True:
                chunk = await file.read(1024 * 1024)
                if not chunk:
                    break

                file_size += len(chunk)

                if file_size > 500 * 1024 * 1024:
                    raise HTTPException(
                        status_code=413,
                        detail="Audio file exceeds the 500 MB limit.",
                    )

                destination.write(chunk)

        if file_size == 0:
            raise HTTPException(
                status_code=400,
                detail="Uploaded audio file is empty.",
            )

        with session_scope() as session:
            meeting = create_meeting(
                session,
                title=(title.strip() or file.filename or "Untitled Meeting"),
                audio_filename=file.filename,
                agenda_text=agenda,
            )

            meeting.audio_path = str(stored_path)
            meeting.audio_size_bytes = file_size
            meeting.processing_status = "pending"
            meeting.processing_progress = 0
            meeting.processing_error = None

            meeting_id = meeting.id

        background_tasks.add_task(
            process_meeting_background,
            meeting_id,
            str(stored_path),
            agenda,
            model_size,
            language.strip() or None,
        )

        return {
            "meeting_id": meeting_id,
            "title": title.strip() or file.filename,
            "message": "Audio uploaded successfully. Processing started.",
            "processing_status": "pending",
        }

    except Exception:
        if stored_path.exists():
            stored_path.unlink()
        raise

    finally:
        await file.close()



@app.get("/")
def home():
    return {
        "message": "Welcome to MeetingMind API",
        "status": "Running successfully"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "project": "MeetingMind"
    }
@app.get("/api/storage")
def get_storage_usage():
    try:
        engine = get_engine()

        with engine.connect() as connection:
            result = connection.exec_driver_sql(
                "SELECT pg_database_size(current_database())"
            )
            storage_bytes = result.scalar()

        return {
            "storage_bytes": storage_bytes,
            "storage_mb": round(storage_bytes / (1024 * 1024), 2),
            "storage_gb": round(storage_bytes / (1024 * 1024 * 1024), 4)
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not calculate storage usage: {str(error)}"
        )
@app.get("/api/settings")
def get_app_settings():
    session = get_session()
    try:
        settings = session.query(AppSettings).filter(
            AppSettings.id == 1
        ).first()

        if settings is None:
            settings = AppSettings(id=1)
            session.add(settings)
            session.commit()
            session.refresh(settings)

        return {
            "profile_name": settings.profile_name,
            "profile_email": settings.profile_email,
            "workspace_name": settings.workspace_name,
            "default_meeting_title": settings.default_meeting_title,
            "default_agenda": settings.default_agenda,
            "language": settings.language,
            "timezone": settings.timezone,
            "dark_mode": settings.dark_mode,
            "notifications_enabled": settings.notifications_enabled,
            "settings_data": json.loads(settings.settings_data or "{}")
        }
    finally:
        session.close()


@app.put("/api/settings")
def save_app_settings(data: dict):
    session = get_session()
    try:
        settings = session.query(AppSettings).filter(
            AppSettings.id == 1
        ).first()

        if settings is None:
            settings = AppSettings(id=1)
            session.add(settings)

        allowed_fields = [
            "profile_name",
            "profile_email",
            "workspace_name",
            "default_meeting_title",
            "default_agenda",
            "language",
            "timezone",
            "dark_mode",
            "notifications_enabled"
        ]

        for field in allowed_fields:
            if field in data:
                setattr(settings, field, data[field])

        if "settings_data" in data:
            settings.settings_data = json.dumps(data["settings_data"])

        session.commit()

        return {"message": "Settings saved successfully"}

    except Exception:
        session.rollback()
        raise
    finally:
        session.close()


@app.get("/api/meetings")
def list_meetings():
    session = get_session()
    try:
        meetings = get_meeting_history(session)
        return [
            {
                "id": meeting.id,
                "title": meeting.title,
                "audio_filename": meeting.audio_filename,
            "processing_status": meeting.processing_status,
            "processing_progress": meeting.processing_progress,
            "processing_error": meeting.processing_error,
                "processing_status": meeting.processing_status,
                "processing_progress": meeting.processing_progress,
                "processing_error": meeting.processing_error,
                "duration_seconds": meeting.duration_seconds,
                "agenda_text": meeting.agenda_text,
                "processing_status": meeting.processing_status,
                "processing_progress": meeting.processing_progress,
                "processing_error": meeting.processing_error,
                "created_at": (
                    meeting.created_at.isoformat()
                    if meeting.created_at else None
                )
            }
            for meeting in meetings
        ]
    finally:
        session.close()
@app.get("/api/meetings/export")
def export_meeting_data():
    session = get_session()
    try:
        meetings = get_meeting_history(session)
        export_data = []

        for meeting in meetings:
            detail = get_meeting_detail(session, meeting.id)

            export_data.append({
                "id": detail.id,
                "title": detail.title,
                "audio_filename": detail.audio_filename,
                "duration_seconds": detail.duration_seconds,
                "agenda_text": detail.agenda_text,
                "created_at": (
                    detail.created_at.isoformat()
                    if detail.created_at else None
                ),
                "transcript": {
                    "raw_text": detail.transcript.raw_text,
                    "cleaned_text": detail.transcript.cleaned_text,
                    "language": detail.transcript.language
                } if detail.transcript else None,
                "summary": {
                    "summary_text": detail.summary.summary_text,
                    "decisions": detail.summary.decisions,
                    "agenda_status": detail.summary.agenda_status
                } if detail.summary else None,
                "action_items": [
                    {
                        "task": item.task,
                        "assignee": item.assignee,
                        "deadline": item.deadline,
                        "is_completed": item.is_completed
                    }
                    for item in detail.action_items
                ]
            })

        return JSONResponse(
            content={"meetings": export_data},
            headers={
                "Content-Disposition":
                'attachment; filename="meetingmind-data-export.json"'
            }
        )
    finally:
        session.close()
@app.get("/api/meetings/export/csv")
def export_meetings_csv():
    session = get_session()
    try:
        meetings = get_meeting_history(session)
        output = io.StringIO()
        writer = csv.writer(output)

        writer.writerow([
            "Meeting ID",
            "Meeting Title",
            "Date",
            "Duration (Seconds)",
            "Agenda",
            "Transcript",
            "Summary",
            "Task",
            "Assignee",
            "Deadline",
            "Completed"
        ])

        for meeting in meetings:
            detail = get_meeting_detail(session, meeting.id)

            transcript = (
                detail.transcript.raw_text
                if detail.transcript else ""
            )
            summary = (
                detail.summary.summary_text
                if detail.summary else ""
            )

            if detail.action_items:
                for item in detail.action_items:
                    writer.writerow([
                        detail.id,
                        detail.title,
                        detail.created_at,
                        detail.duration_seconds,
                        detail.agenda_text,
                        transcript,
                        summary,
                        item.task,
                        item.assignee,
                        item.deadline,
                        item.is_completed
                    ])
            else:
                writer.writerow([
                    detail.id,
                    detail.title,
                    detail.created_at,
                    detail.duration_seconds,
                    detail.agenda_text,
                    transcript,
                    summary,
                    "",
                    "",
                    "",
                    ""
                ])

        return Response(
            content=output.getvalue(),
            media_type="text/csv",
            headers={
                "Content-Disposition":
                'attachment; filename="meetingmind-export.csv"'
            }
        )
    finally:
        session.close()

@app.get("/api/meetings/export/pdf")
def export_meetings_pdf():
    session = get_session()
    try:
        meetings = get_meeting_history(session)

        buffer = io.BytesIO()
        document = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            title="MeetingMind Data Export"
        )

        styles = getSampleStyleSheet()
        story = [
            Paragraph("MeetingMind - Meeting Data Export", styles["Title"]),
            Spacer(1, 20)
        ]

        for meeting in meetings:
            detail = get_meeting_detail(session, meeting.id)

            story.append(Paragraph(
                escape(str(detail.title or "Untitled Meeting")),
                styles["Heading1"]
            ))

            details = [
                f"Meeting ID: {detail.id}",
                f"Date: {detail.created_at or 'N/A'}",
                f"Duration: {detail.duration_seconds or 0} seconds",
                f"Agenda: {detail.agenda_text or 'N/A'}"
            ]

            for line in details:
                story.append(Paragraph(escape(line), styles["Normal"]))

            story.append(Spacer(1, 10))
            story.append(Paragraph("Transcript", styles["Heading2"]))

            transcript = (
                detail.transcript.raw_text
                if detail.transcript else "No transcript"
            )
            story.append(Paragraph(
                escape(str(transcript)).replace("\n", "<br/>"),
                styles["Normal"]
            ))

            story.append(Paragraph("Summary", styles["Heading2"]))

            summary = (
                detail.summary.summary_text
                if detail.summary else "No summary"
            )
            story.append(Paragraph(
                escape(str(summary)).replace("\n", "<br/>"),
                styles["Normal"]
            ))

            story.append(Paragraph("Action Items", styles["Heading2"]))

            if detail.action_items:
                for item in detail.action_items:
                    task_text = (
                        f"Task: {item.task} | "
                        f"Assignee: {item.assignee or 'N/A'} | "
                        f"Deadline: {item.deadline or 'N/A'} | "
                        f"Completed: {item.is_completed}"
                    )
                    story.append(Paragraph(
                        escape(task_text),
                        styles["Normal"]
                    ))
            else:
                story.append(Paragraph(
                    "No action items",
                    styles["Normal"]
                ))

            story.append(Spacer(1, 25))

        if not meetings:
            story.append(Paragraph(
                "No meeting data available.",
                styles["Normal"]
            ))

        document.build(story)
        buffer.seek(0)

        return Response(
            content=buffer.getvalue(),
            media_type="application/pdf",
            headers={
                "Content-Disposition":
                'attachment; filename="meetingmind-export.pdf"'
            }
        )
    finally:
        session.close()
@app.get("/api/meetings/export/txt")
def export_meetings_txt():
    session = get_session()
    try:
        meetings = get_meeting_history(session)
        lines = ["MEETINGMIND - MEETING DATA EXPORT", "=" * 45, ""]

        for meeting in meetings:
            detail = get_meeting_detail(session, meeting.id)

            lines.extend([
                f"Meeting: {detail.title}",
                f"Meeting ID: {detail.id}",
                f"Date: {detail.created_at}",
                f"Duration: {detail.duration_seconds} seconds",
                f"Agenda: {detail.agenda_text or 'N/A'}",
                "",
                "TRANSCRIPT",
                detail.transcript.raw_text if detail.transcript else "No transcript",
                "",
                "SUMMARY",
                detail.summary.summary_text if detail.summary else "No summary",
                "",
                "ACTION ITEMS"
            ])

            for item in detail.action_items:
                lines.append(
                    f"- {item.task} | Assignee: {item.assignee or 'N/A'} | "
                    f"Deadline: {item.deadline or 'N/A'} | "
                    f"Completed: {item.is_completed}"
                )

            lines.extend(["", "-" * 45, ""])

        content = "\n".join(lines)

        return Response(
            content=content,
            media_type="text/plain",
            headers={
                "Content-Disposition":
                'attachment; filename="meetingmind-export.txt"'
            }
        )
    finally:
        session.close()

@app.get("/api/meetings/{meeting_id}")
def meeting_details(meeting_id: int):
    session = get_session()
    try:
        meeting = get_meeting_detail(session, meeting_id)

        if meeting is None:
            raise HTTPException(
                status_code=404,
                detail="Meeting not found"
            )

        return {
            "id": meeting.id,
            "title": meeting.title,
            "audio_filename": meeting.audio_filename,
            "processing_status": meeting.processing_status,
            "processing_progress": meeting.processing_progress,
            "processing_error": meeting.processing_error,
            "duration_seconds": meeting.duration_seconds,
            "agenda_text": meeting.agenda_text,
            "created_at": (
                meeting.created_at.isoformat()
                if meeting.created_at else None
            ),
            "transcript": (
                {
                    "raw_text": meeting.transcript.raw_text,
                    "cleaned_text": meeting.transcript.cleaned_text,
                    "language": meeting.transcript.language
                }
                if meeting.transcript else None
            ),
            "summary": (
                {
                    "summary_text": meeting.summary.summary_text,
                    "decisions": parse_json(meeting.summary.decisions),
                    "agenda_status": parse_json(
                        meeting.summary.agenda_status
                    )
                }
                if meeting.summary else None
            ),
            "action_items": [
                {
                    "id": item.id,
                    "task": item.task,
                    "assignee": item.assignee,
                    "deadline": item.deadline,
                    "is_completed": item.is_completed
                }
                for item in meeting.action_items
            ]
               }

    finally:
        session.close()

@app.patch("/api/action-items/{item_id}/complete")
def complete_action_item(item_id: int):
    session = get_session()
    try:
        item = session.query(ActionItem).filter(
            ActionItem.id == item_id
        ).first()

        if item is None:
            raise HTTPException(
                status_code=404,
                detail="Action item not found"
            )

        item.is_completed = True
        session.commit()

        return {
            "message": "Task marked as completed",
            "id": item.id,
            "is_completed": item.is_completed
        }

    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
@app.patch("/api/action-items/{item_id}/status")
def update_action_item_api(item_id: int, data: dict):
    session = get_session()
    try:
        is_completed = data.get("is_completed")

        if not isinstance(is_completed, bool):
            raise HTTPException(
                status_code=400,
                detail="is_completed must be true or false"
            )

        updated = update_action_item_status(
            session, item_id, is_completed
        )

        if not updated:
            raise HTTPException(
                status_code=404,
                detail="Action item not found"
            )

        session.commit()

        return {
            "message": "Task status updated successfully",
            "id": item_id,
            "is_completed": is_completed
        }

    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
@app.patch("/api/meetings/{meeting_id}/rename")
def rename_meeting_api(meeting_id: int, data: dict):
    session = get_session()
    try:
        meeting = get_meeting_detail(session, meeting_id)

        if meeting is None:
            raise HTTPException(status_code=404, detail="Meeting not found")

        new_title = data.get("title", "").strip()

        if not new_title:
            raise HTTPException(status_code=400, detail="Title cannot be empty")

        meeting.title = new_title
        session.commit()

        return {"message": "Meeting renamed successfully"}

    except Exception:
        session.rollback()
        raise

    finally:
        session.close()




@app.delete("/api/meetings")
def delete_all_meetings():
    session = get_session()
    try:
        meetings = get_meeting_history(session)
        count = len(meetings)

        for meeting in meetings:
            delete_meeting(session, meeting.id)

        session.commit()

        return {
            "message": "All meeting history deleted successfully",
            "deleted_count": count
        }

    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
@app.delete("/api/meetings/{meeting_id}")
def delete_single_meeting(meeting_id: int):
    session = get_session()
    try:
        meeting = session.query(Meeting).filter(
            Meeting.id == meeting_id
        ).first()

        if not meeting:
            raise HTTPException(
                status_code=404,
                detail="Meeting not found"
            )

        delete_meeting(session, meeting_id)
        session.commit()

        return {
            "message": "Meeting deleted successfully",
            "meeting_id": meeting_id
        }

    except Exception:
        session.rollback()
        raise

    finally:
        session.close()





