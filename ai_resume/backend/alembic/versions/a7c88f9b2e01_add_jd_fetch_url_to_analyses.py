"""add_jd_fetch_url_to_analyses

Revision ID: a7c88f9b2e01
Revises: d99bfaae1863
Create Date: 2026-05-01 12:00:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a7c88f9b2e01"
down_revision: Union[str, None] = "d99bfaae1863"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("analyses", sa.Column("jd_fetch_url", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("analyses", "jd_fetch_url")
