from database import initialize_database, get_connection
from flask import Flask, jsonify, request, send_from_directory
import subprocess
import os
from pathlib import Path

app = Flask(__name__)
initialize_database()
# Путь к корню проекта
PROJECT_DIR = Path(__file__).resolve().parent.parent

# Путь к C++ программе
FIM_PATH = PROJECT_DIR / "fim.exe"

# Путь к библиотекам MSYS2
MSYS2_BIN = Path(r"C:\msys64\ucrt64\bin")


@app.route("/")
def home():
    return send_from_directory(PROJECT_DIR / "frontend", "index.html")

@app.route("/style.css")
def serve_css():
    return send_from_directory(PROJECT_DIR / "frontend", "style.css")


@app.route("/script.js")
def serve_js():
    return send_from_directory(PROJECT_DIR / "frontend", "script.js")

@app.route("/hash", methods=["POST"])
def calculate_hash():
    data = request.get_json()

    if not data or "path" not in data:
        return jsonify({"error": "File path is required"}), 400

    file_path = Path(data["path"])

    if not file_path.is_file():
        return jsonify({"error": "File not found"}), 404

    try:
        # Добавляем библиотеки MSYS2 в PATH
        env = os.environ.copy()
        env["PATH"] = str(MSYS2_BIN) + os.pathsep + env.get("PATH", "")

        result = subprocess.run(
            [str(FIM_PATH), str(file_path)],
            capture_output=True,
            text=True,
            check=True,
            env=env
        )

        return jsonify({
            "status": "success",
            "path": str(file_path),
            "sha256": result.stdout.strip()
        })

    except subprocess.CalledProcessError as error:
        return jsonify({
            "error": error.stderr.strip() or
                     f"C++ program exited with code {error.returncode}"
        }), 500
    

@app.route("/monitor", methods=["POST"])
def monitor_file():
    data = request.get_json()

    if not data or "path" not in data:
        return jsonify({"error": "File path is required"}), 400

    file_path = Path(data["path"])

    if not file_path.is_file():
        return jsonify({"error": "File not found"}), 404

    resolved_path = str(file_path.resolve())

    # Проверяем, не отслеживается ли файл уже
    with get_connection() as connection:
        existing_file = connection.execute(
            "SELECT id FROM monitored_files WHERE file_path = ?",
            (resolved_path,)
        ).fetchone()

    if existing_file is not None:
        return jsonify({
            "status": "error",
            "message": "File is already being monitored"
        }), 409

    try:
        env = os.environ.copy()
        env["PATH"] = str(MSYS2_BIN) + os.pathsep + env.get("PATH", "")

        result = subprocess.run(
            [str(FIM_PATH), resolved_path],
            capture_output=True,
            text=True,
            check=True,
            env=env
        )

        file_hash = result.stdout.strip()

        with get_connection() as connection:
            connection.execute(
                """
                INSERT INTO monitored_files (file_path, sha256)
                VALUES (?, ?)
                """,
                (resolved_path, file_hash)
            )

        return jsonify({
            "status": "success",
            "message": "File added to monitoring",
            "path": resolved_path,
            "sha256": file_hash
        })

    except subprocess.CalledProcessError as error:
        return jsonify({
            "error": error.stderr.strip() or
                     f"C++ program exited with code {error.returncode}"
        }), 500

@app.route("/check", methods=["GET"])
def check_files():
    with get_connection() as connection:
        records = connection.execute(
            "SELECT file_path, sha256 FROM monitored_files"
        ).fetchall()

    results = []

    for file_path, saved_hash in records:
        path = Path(file_path)

        current_hash = None

        if not path.is_file():
            status = "deleted"

        else:
            try:
                env = os.environ.copy()
                env["PATH"] = str(MSYS2_BIN) + os.pathsep + env.get("PATH", "")

                result = subprocess.run(
                    [str(FIM_PATH), str(path)],
                    capture_output=True,
                    text=True,
                    check=True,
                    env=env
                )

                current_hash = result.stdout.strip()

                if current_hash == saved_hash:
                    status = "unchanged"
                else:
                    status = "modified"

            except subprocess.CalledProcessError as error:
                status = "error"

        # Сохраняем результат проверки в историю
        with get_connection() as connection:
            connection.execute(
                """
                INSERT INTO check_history (
                    file_path,
                    status,
                    saved_hash,
                    current_hash
                )
                VALUES (?, ?, ?, ?)
                """,
                (file_path, status, saved_hash, current_hash)
            )

        result_data = {
            "path": file_path,
            "status": status
        }

        if current_hash is not None:
            result_data["saved_hash"] = saved_hash
            result_data["current_hash"] = current_hash

        results.append(result_data)

    return jsonify({
        "status": "success",
        "checked_files": len(results),
        "results": results
    })

@app.route("/files", methods=["GET"])
def get_monitored_files():
    with get_connection() as connection:
        records = connection.execute(
            """
            SELECT id, file_path, sha256, created_at, updated_at
            FROM monitored_files
            ORDER BY id
            """
        ).fetchall()

    files = []

    for record in records:
        files.append({
            "id": record[0],
            "path": record[1],
            "sha256": record[2],
            "created_at": record[3],
            "updated_at": record[4]
        })

    return jsonify({
        "status": "success",
        "count": len(files),
        "files": files
    })

@app.route("/unmonitor/<int:file_id>", methods=["DELETE"])
def unmonitor_file(file_id):
    with get_connection() as connection:
        cursor = connection.execute(
            "DELETE FROM monitored_files WHERE id = ?",
            (file_id,)
        )

        if cursor.rowcount == 0:
            return jsonify({
                "status": "error",
                "message": "File not found in monitoring list"
            }), 404

    return jsonify({
        "status": "success",
        "message": "File removed from monitoring",
        "id": file_id
    })

@app.route("/history", methods=["GET"])
def get_check_history():
    with get_connection() as connection:
        records = connection.execute(
            """
            SELECT id, file_path, status, saved_hash,
                   current_hash, checked_at
            FROM check_history
            ORDER BY id DESC
            """
        ).fetchall()

    history = []

    for record in records:
        history.append({
            "id": record[0],
            "path": record[1],
            "status": record[2],
            "saved_hash": record[3],
            "current_hash": record[4],
            "checked_at": record[5]
        })

    return jsonify({
        "status": "success",
        "count": len(history),
        "history": history
    })




if __name__ == "__main__":
    app.run(debug=True)
