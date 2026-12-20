
from flask import Flask, jsonify, request
import subprocess
import os
from pathlib import Path

app = Flask(__name__)

# Путь к корню проекта
PROJECT_DIR = Path(__file__).resolve().parent.parent

# Путь к C++ программе
FIM_PATH = PROJECT_DIR / "fim.exe"

# Путь к библиотекам MSYS2
MSYS2_BIN = Path(r"C:\msys64\ucrt64\bin")


@app.route("/")
def home():
    return jsonify({
        "status": "success",
        "message": "FileIntegrityMonitor backend is running"
    })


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


if __name__ == "__main__":
    app.run(debug=True)
