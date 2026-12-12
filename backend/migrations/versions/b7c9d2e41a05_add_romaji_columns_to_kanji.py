"""add romaji columns to kanji

Revision ID: b7c9d2e41a05
Revises: 5aa4825de48c
Create Date: 2026-12-12

Nut "Hien Romaji" o tab Kanji khong hien gi vi bang kanji chua co
truong romaji. Them onyomi_romaji, kunyomi_romaji, example_romaji
(nullable: Kanji admin tu them co the de trong). Du lieu romaji cho
79 chu seed duoc nap boi seed.py (upsert tu kanji_romaji_data.py);
DB local cu chi can chay lai seed.py, seed tu bo sung cot neu thieu.
"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b7c9d2e41a05'
down_revision = '5aa4825de48c'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('kanji', schema=None) as batch_op:
        batch_op.add_column(sa.Column('onyomi_romaji', sa.String(length=100), nullable=True))
        batch_op.add_column(sa.Column('kunyomi_romaji', sa.String(length=100), nullable=True))
        batch_op.add_column(sa.Column('example_romaji', sa.Text(), nullable=True))


def downgrade():
    with op.batch_alter_table('kanji', schema=None) as batch_op:
        batch_op.drop_column('example_romaji')
        batch_op.drop_column('kunyomi_romaji')
        batch_op.drop_column('onyomi_romaji')
