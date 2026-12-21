
import sqlite3
from pathlib import Path

# Путь к корню проекта
PROJECT_DIR = Path(__file__).resolve().parent.parent

# Путь к файлу базы данных
DATABASE_PATH = PROJECT_DIR / "database" / "fim.db"


def get_connection():
    """Создаёт подключение к базе данных."""
    return sqlite3.connect(DATABASE_PATH)


def initialize_database():
    """Создаёт необходимые таблицы базы данных."""
    with get_connection() as connection:

        # Таблица отслеживаемых файлов
        connection.execute("""
            CREATE TABLE IF NOT EXISTS monitored_files (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                file_path TEXT NOT NULL UNIQUE,
                sha256 TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Таблица истории проверок
        connection.execute("""
            CREATE TABLE IF NOT EXISTS check_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                file_path TEXT NOT NULL,
                status TEXT NOT NULL,
                saved_hash TEXT,
                current_hash TEXT,
                checked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)


if __name__ == "__main__":
    initialize_database()
    print("Database initialized successfully.")
