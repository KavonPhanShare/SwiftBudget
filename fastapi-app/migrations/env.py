from logging.config import fileConfig
from sqlalchemy import engine_from_config
from sqlalchemy import pool
from alembic import context

# --- IMPORT YOUR MODELS HERE ---
# Assuming your Base and models are in main.py
from models import Base 
# -------------------------------

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# --- SET METADATA ---
target_metadata = Base.metadata
# --------------------

def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        # Tells Alembic to include the 'inventory' schema
        include_schemas=True, 
        version_table_schema='inventory'
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection, 
            target_metadata=target_metadata,
            # CRITICAL: Since you used __table_args__ = {"schema": "inventory"}
            include_schemas=True,
            version_table_schema='inventory'
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()