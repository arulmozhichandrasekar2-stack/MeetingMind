from datetime import datetime, timezone
from sqlalchemy import (Column, Integer, String, Text, Float, DateTime, ForeignKey, Boolean, BigInteger)
from sqlalchemy.orm import relationship
from app.db.session import Base

class Meeting(Base):
    __tablename__ = "meetings"

    id = Column(Integer, primary_key=True)
    title = Column(String(255), nullable=False)
    audio_filename = Column(String(255))
    audio_path = Column(String(1024))
    audio_size_bytes = Column(BigInteger)
    duration_seconds = Column(Float)

    processing_status = Column(
        String(20),
        default="pending",
        nullable=False
    )
    processing_progress = Column(
        Integer,
        default=0,
        nullable=False
    )
    processing_error = Column(Text, nullable=True)

    agenda_text = Column(Text)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    transcript = relationship(
        "Transcript",
        back_populates="meeting",
        uselist=False,
        cascade="all, delete-orphan"
    )
    summary = relationship(
        "Summary",
        back_populates="meeting",
        uselist=False,
        cascade="all, delete-orphan"
    )
    action_items = relationship(
        "ActionItem",
        back_populates="meeting",
        cascade="all, delete-orphan"
    )
class Transcript(Base):
    __tablename__ = "transcripts"

    id = Column(Integer, primary_key=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id"), nullable=False, unique=True)
    raw_text = Column(Text)
    cleaned_text = Column(Text)
    language = Column(String(10), default="en")
    meeting = relationship("Meeting", back_populates="transcript")
class Summary(Base):
    __tablename__ = "summaries"

    id = Column(Integer, primary_key=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id"), nullable=False, unique=True)
    summary_text = Column(Text)
    decisions = Column(Text)
    agenda_status = Column(Text)
    meeting = relationship("Meeting", back_populates="summary")

class ActionItem(Base):
    __tablename__ = "action_items"

    id = Column(Integer, primary_key=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id"), nullable=False)
    assignee = Column(String(255))
    task = Column(Text, nullable=False)
    deadline = Column(String(100)) # keep as string unless want strict date parsing from LLM output
    is_completed = Column(Boolean, default=False)
    meeting = relationship("Meeting", back_populates="action_items")
class AppSettings(Base):
    __tablename__ = "app_settings"

    id = Column(Integer, primary_key=True, default=1)
    profile_name = Column(String(255), default="Arulmozhi")
    profile_email = Column(String(255), default="")
    workspace_name = Column(String(255), default="MeetingMind")
    default_meeting_title = Column(String(255), default="")
    default_agenda = Column(Text, default="")
    language = Column(String(50), default="English")
    timezone = Column(String(100), default="Asia/Kolkata")
    dark_mode = Column(Boolean, default=False)
    notifications_enabled = Column(Boolean, default=True)
    settings_data = Column(Text, default="{}")
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )
class UserSession(Base):
    __tablename__ = "user_sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    token_jti = Column(String(255), unique=True, nullable=False, index=True)
    device_name = Column(String(255), default="Unknown Device")
    ip_address = Column(String(100))
    user_agent = Column(Text)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )
    last_active_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )
    expires_at = Column(DateTime(timezone=True), nullable=False)
    is_active = Column(Boolean, default=True)