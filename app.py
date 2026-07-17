import os
import sqlite3
from datetime import datetime, timezone

from flask import Flask, jsonify, render_template, request


app = Flask(__name__)

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DATABASE_PATH = os.path.join(BASE_DIR, "innovartus.db")


def get_database_connection():
    """Create and return an SQLite database connection."""
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    """Create the tasks table if it does not already exist."""
    connection = get_database_connection()

    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            completed INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        )
        """
    )

    connection.commit()
    connection.close()


@app.route("/")
def home():
    """Display the main application page."""
    return render_template("index.html")


@app.route("/api/tasks", methods=["GET"])
def get_tasks():
    """Return all tasks from the database."""
    connection = get_database_connection()

    tasks = connection.execute(
        """
        SELECT id, title, completed, created_at
        FROM tasks
        ORDER BY id DESC
        """
    ).fetchall()

    connection.close()

    return jsonify(
        [
            {
                "id": task["id"],
                "title": task["title"],
                "completed": bool(task["completed"]),
                "created_at": task["created_at"],
            }
            for task in tasks
        ]
    )


@app.route("/api/tasks", methods=["POST"])
def create_task():
    """Create a new task."""
    data = request.get_json(silent=True) or {}
    title = str(data.get("title", "")).strip()

    if not title:
        return jsonify({"error": "Task title is required."}), 400

    if len(title) > 150:
        return jsonify(
            {"error": "Task title cannot exceed 150 characters."}
        ), 400

    created_at = datetime.now(timezone.utc).strftime(
        "%Y-%m-%d %H:%M:%S"
    )

    connection = get_database_connection()

    cursor = connection.execute(
        """
        INSERT INTO tasks (title, completed, created_at)
        VALUES (?, 0, ?)
        """,
        (title, created_at),
    )

    connection.commit()
    task_id = cursor.lastrowid
    connection.close()

    return (
        jsonify(
            {
                "id": task_id,
                "title": title,
                "completed": False,
                "created_at": created_at,
            }
        ),
        201,
    )


@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    """Update the title or completion status of a task."""
    data = request.get_json(silent=True) or {}

    connection = get_database_connection()

    task = connection.execute(
        """
        SELECT id, title, completed, created_at
        FROM tasks
        WHERE id = ?
        """,
        (task_id,),
    ).fetchone()

    if task is None:
        connection.close()
        return jsonify({"error": "Task not found."}), 404

    title = str(data.get("title", task["title"])).strip()
    completed = data.get(
        "completed",
        bool(task["completed"]),
    )

    if not title:
        connection.close()
        return jsonify({"error": "Task title is required."}), 400

    if len(title) > 150:
        connection.close()
        return jsonify(
            {"error": "Task title cannot exceed 150 characters."}
        ), 400

    connection.execute(
        """
        UPDATE tasks
        SET title = ?, completed = ?
        WHERE id = ?
        """,
        (
            title,
            int(bool(completed)),
            task_id,
        ),
    )

    connection.commit()
    connection.close()

    return jsonify(
        {
            "message": "Task updated successfully.",
            "id": task_id,
            "title": title,
            "completed": bool(completed),
            "created_at": task["created_at"],
        }
    )


@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    """Delete a task from the database."""
    connection = get_database_connection()

    cursor = connection.execute(
        """
        DELETE FROM tasks
        WHERE id = ?
        """,
        (task_id,),
    )

    connection.commit()
    deleted_rows = cursor.rowcount
    connection.close()

    if deleted_rows == 0:
        return jsonify({"error": "Task not found."}), 404

    return jsonify(
        {"message": "Task deleted successfully."}
    )


@app.route("/health")
def health_check():
    """Return a basic application health response."""
    return jsonify(
        {
            "status": "healthy",
            "application": "Innovartus SaaS",
        }
    )


initialize_database()


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))

    app.run(
        host="0.0.0.0",
        port=port,
        debug=True,
    )