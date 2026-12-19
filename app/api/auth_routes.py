import uuid
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from jose import JWTError

from app.db.session import session_scope
from app.db.models import User, UserSession
from app.auth import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
security = HTTPBearer()


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=255)
    email: str = Field(min_length=5, max_length=255)
    password: str = Field(min_length=8, max_length=72)


class LoginRequest(BaseModel):
    email: str
    password: str
class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=72)


@router.post("/register")
def register(data: RegisterRequest):
    email = data.email.strip().lower()

    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Enter a valid email address")

    with session_scope() as session:
        existing_user = session.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists"
            )

        user = User(
            name=data.name.strip(),
            email=email,
            hashed_password=hash_password(data.password)
        )

        session.add(user)
        session.flush()

        return {
            "message": "Account created successfully",
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email
            }
        }

@router.post("/login")
def login(data: LoginRequest, request: Request):
    email = data.email.strip().lower()

    with session_scope() as session:
        user = session.query(User).filter(
            User.email == email
        ).first()

        if not user or not verify_password(
            data.password, user.hashed_password
        ):
            raise HTTPException(
                status_code=401,
                detail="Incorrect email or password"
            )

        if not user.is_active:
            raise HTTPException(
                status_code=403,
                detail="This account is inactive"
            )

        session_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc)
        expires_at = now + timedelta(days=30)

        user_agent = request.headers.get("user-agent", "Unknown")

        login_session = UserSession(
            user_id=user.id,
            token_jti=session_id,
            device_name="Browser",
            ip_address=request.client.host if request.client else None,
            user_agent=user_agent,
            created_at=now,
            last_active_at=now,
            expires_at=expires_at,
            is_active=True
        )

        session.add(login_session)

        token = create_access_token(user.id, session_id)

        return {
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email
            }
        }
@router.get("/me")
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload.get("sub"))
        session_id = payload.get("jti")
    except (JWTError, ValueError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login session"
        )

    if not session_id:
        raise HTTPException(
            status_code=401,
            detail="Invalid login session"
        )

    with session_scope() as session:
        login_session = session.query(UserSession).filter(
            UserSession.user_id == user_id,
            UserSession.token_jti == session_id,
            UserSession.is_active == True
        ).first()

        if not login_session:
            raise HTTPException(
                status_code=401,
                detail="Session revoked or not found"
            )

        user = session.query(User).filter(
            User.id == user_id,
            User.is_active == True
        ).first()

        if not user:
            raise HTTPException(
                status_code=401,
                detail="User account not found or inactive"
            )

        login_session.last_active_at = datetime.now(timezone.utc)

        return {
            "id": user.id,
            "name": user.name,
            "email": user.email
        }
@router.post("/change-password")
def change_password(
    data: ChangePasswordRequest,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload.get("sub"))
        session_id = payload.get("jti")
    except (JWTError, ValueError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login session"
        )

    with session_scope() as session:
        login_session = session.query(UserSession).filter(
            UserSession.user_id == user_id,
            UserSession.token_jti == session_id,
            UserSession.is_active == True
        ).first()

        if not login_session:
            raise HTTPException(
                status_code=401,
                detail="Session revoked or not found"
            )
        user = session.query(User).filter(
            User.id == user_id,
            User.is_active == True
        ).first()

        if not user:
            raise HTTPException(
                status_code=401,
                detail="User account not found or inactive"
            )

        if not verify_password(
            data.current_password,
            user.hashed_password
        ):
            raise HTTPException(
                status_code=400,
                detail="Current password is incorrect"
            )

        if verify_password(
            data.new_password,
            user.hashed_password
        ):
            raise HTTPException(
                status_code=400,
                detail="New password must be different"
            )

        user.hashed_password = hash_password(data.new_password)

        return {
            "message": "Password changed successfully"
        }
@router.get("/sessions")
def get_active_sessions(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload.get("sub"))
        current_session_id = payload.get("jti")
    except (JWTError, ValueError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login session"
        )

    if not current_session_id:
        raise HTTPException(
            status_code=401,
            detail="Invalid login session"
        )

    with session_scope() as session:
        current_session = session.query(UserSession).filter(
            UserSession.user_id == user_id,
            UserSession.token_jti == current_session_id,
            UserSession.is_active == True
        ).first()

        if not current_session:
            raise HTTPException(
                status_code=401,
                detail="Session revoked or not found"
            )

        sessions = session.query(UserSession).filter(
            UserSession.user_id == user_id,
            UserSession.is_active == True
        ).order_by(UserSession.last_active_at.desc()).all()

        return {
            "sessions": [
                {
                    "id": item.id,
                    "device_name": item.device_name,
                    "ip_address": item.ip_address,
                    "created_at": item.created_at,
                    "last_active_at": item.last_active_at,
                    "expires_at": item.expires_at,
                    "is_current": item.token_jti == current_session_id
                }
                for item in sessions
            ]
        }
@router.delete("/sessions/{session_id}")
def revoke_session(
    session_id: int,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload.get("sub"))
        current_session_id = payload.get("jti")
    except (JWTError, ValueError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login session"
        )

    with session_scope() as session:
        current_session = session.query(UserSession).filter(
            UserSession.user_id == user_id,
            UserSession.token_jti == current_session_id,
            UserSession.is_active == True
        ).first()

        if not current_session:
            raise HTTPException(
                status_code=401,
                detail="Session revoked or not found"
            )

        target_session = session.query(UserSession).filter(
            UserSession.id == session_id,
            UserSession.user_id == user_id,
            UserSession.is_active == True
        ).first()

        if not target_session:
            raise HTTPException(
                status_code=404,
                detail="Active session not found"
            )

        if target_session.token_jti == current_session_id:
            raise HTTPException(
                status_code=400,
                detail="Use logout to end your current session"
            )

        target_session.is_active = False

        return {
            "message": "Session revoked successfully"
        }
@router.post("/logout-all")
def logout_all_sessions(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload.get("sub"))
        current_session_id = payload.get("jti")
    except (JWTError, ValueError, TypeError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login session"
        )

    with session_scope() as session:
        current_session = session.query(UserSession).filter(
            UserSession.user_id == user_id,
            UserSession.token_jti == current_session_id,
            UserSession.is_active == True
        ).first()

        if not current_session:
            raise HTTPException(
                status_code=401,
                detail="Session revoked or not found"
            )

        session.query(UserSession).filter(
            UserSession.user_id == user_id,
            UserSession.is_active == True
        ).update(
            {"is_active": False},
            synchronize_session=False
        )

        return {
            "message": "Logged out from all devices successfully"
        }
