from __future__ import annotations

import uuid

from sqlalchemy import DateTime, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.core.database import Base


class User(Base):
    """Registered account that owns resume analyses.

    Fields
    ------
    id
        Primary key; stable public identifier for the user (UUID v4).
    full_name
        Display name shown in the product (not used for login).
    email
        Unique login identifier; compared case-sensitively as stored (normalize in app layer if needed).
    password_hash
        Stored credential only as a hash (e.g. bcrypt); never store plain text passwords.
    role
        Authorization hint, for example *user* or *admin*; enforce permissions in routes/services.
    created_at
        Row creation time (database server clock).
    updated_at
        Last update time; refreshed automatically when ORM updates the row.
    analyses
        Analyses linked to this user; empty list if none. Cascading deletes remove analyses when the user is deleted (see FK on ``Analysis.user_id``).
    """

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="user")
    created_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    analyses: Mapped[list["Analysis"]] = relationship(
        "Analysis",
        back_populates="user",
    )
