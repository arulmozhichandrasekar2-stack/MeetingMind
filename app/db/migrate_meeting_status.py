
from sqlalchemy import inspect, text

from app.db.session import get_engine


def migrate():
    engine = get_engine()

    columns_to_add = {
        "processing_status": (
            "VARCHAR(20) NOT NULL DEFAULT 'completed'"
        ),
        "processing_progress": (
            "INTEGER NOT NULL DEFAULT 100"
        ),
        "processing_error": "TEXT"
    }

    with engine.begin() as connection:
        inspector = inspect(connection)

        if "meetings" not in inspector.get_table_names():
            raise RuntimeError("Meetings table does not exist.")

        existing_columns = {
            column["name"]
            for column in inspector.get_columns("meetings")
        }

        for column_name, column_definition in columns_to_add.items():
            if column_name not in existing_columns:
                connection.execute(
                    text(
                        f"ALTER TABLE meetings ADD COLUMN "
                        f"{column_name} {column_definition}"
                    )
                )
                print(f"Added column: {column_name}")
            else:
                print(f"Already exists: {column_name}")

    print("Meeting status migration completed.")


if __name__ == "__main__":
    migrate()
