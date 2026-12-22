"""add_user_id_to_runs

Revision ID: 2ab743bfc354
Revises: 5f38a8764a0b
Create Date: 2026-12-22 17:21:09.516759

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "2ab743bfc354"
down_revision: str | Sequence[str] | None = "5f38a8764a0b"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("runs", sa.Column("user_id", sa.Uuid(), nullable=False))
    op.create_foreign_key(
        op.f("fk_runs_user_id_users"),
        "runs",
        "users",
        ["user_id"],
        ["id"],
        ondelete="CASCADE",
    )
    op.create_index(op.f("ix_runs_user_id"), "runs", ["user_id"], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f("ix_runs_user_id"), table_name="runs")
    op.drop_constraint(op.f("fk_runs_user_id_users"), "runs", type_="foreignkey")
    op.drop_column("runs", "user_id")
