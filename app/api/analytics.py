
from fastapi import APIRouter
from sqlalchemy import func, extract

from app.db.session import get_session
from app.db.models import Meeting, ActionItem

router = APIRouter(
    prefix="/api/analytics",
    tags=["Meeting Analytics"]
)


@router.get("/")
def get_analytics():
    session = get_session()

    try:
        total_meetings = session.query(
            func.count(Meeting.id)
        ).scalar() or 0

        total_duration = session.query(
            func.coalesce(func.sum(Meeting.duration_seconds), 0)
        ).scalar() or 0

        average_duration = (
            total_duration / total_meetings
            if total_meetings else 0
        )

        total_tasks = session.query(
            func.count(ActionItem.id)
        ).scalar() or 0

        completed_tasks = session.query(
            func.count(ActionItem.id)
        ).filter(
            ActionItem.is_completed.is_(True)
        ).scalar() or 0

        pending_tasks = total_tasks - completed_tasks

        completion_percentage = (
            (completed_tasks / total_tasks) * 100
            if total_tasks else 0
        )

        monthly_meetings = session.query(
            extract("month", Meeting.created_at).label("month"),
            func.count(Meeting.id).label("count")
        ).group_by(
            extract("month", Meeting.created_at)
        ).order_by(
            extract("month", Meeting.created_at)
        ).all()

        return {
            "total_meetings": total_meetings,
            "total_duration_seconds": float(total_duration),
            "total_duration_hours": round(float(total_duration) / 3600, 2),
            "average_duration_seconds": round(float(average_duration), 2),
            "total_action_items": total_tasks,
            "completed_tasks": completed_tasks,
            "pending_tasks": pending_tasks,
            "task_completion_percentage": round(completion_percentage, 2),
            "monthly_meetings": [
                {
                    "month": int(row.month),
                    "count": row.count
                }
                for row in monthly_meetings
            ]
        }

    finally:
        session.close()
