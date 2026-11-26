"""
Durable SQLite Persistence Layer for PRANVYRA.
Stores community hazard reports, sustainability actions & goals, and feedback
submissions across backend restarts using Python stdlib sqlite3.
"""
import json
import os
import sqlite3
import threading
from contextlib import contextmanager
from typing import Any, Dict, List, Optional

_BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
_DEFAULT_DB_PATH = os.path.join(_BACKEND_DIR, "data", "pranvyra.db")
_DB_LOCK = threading.Lock()
_CUSTOM_DB_PATH: Optional[str] = None

DEFAULT_SUSTAINABILITY_GOALS: List[Dict[str, Any]] = [
    {
        "id": "goal-1",
        "title": "Monthly Commute Decarbonization",
        "category": "TRANSPORT",
        "metric_target": 60.0,
        "metric_unit": "kg_co2e",
        "timeframe": "MONTHLY",
        "current_value": 0.0,
        "status": "IN_PROGRESS",
    },
    {
        "id": "goal-2",
        "title": "Household Clean Power Conservation",
        "category": "HOUSEHOLD_ENERGY",
        "metric_target": 50.0,
        "metric_unit": "kwh",
        "timeframe": "MONTHLY",
        "current_value": 0.0,
        "status": "IN_PROGRESS",
    },
    {
        "id": "goal-3",
        "title": "Domestic Water Leak & Rainwater Conservation",
        "category": "WATER_CONSERVATION",
        "metric_target": 3000.0,
        "metric_unit": "liters_water",
        "timeframe": "MONTHLY",
        "current_value": 0.0,
        "status": "IN_PROGRESS",
    },
]


def get_db_path() -> str:
    """Resolves the active SQLite database file path."""
    if _CUSTOM_DB_PATH:
        return _CUSTOM_DB_PATH
    env_path = os.getenv("PRANVYRA_DB_PATH", "").strip()
    if env_path:
        return env_path if os.path.isabs(env_path) else os.path.join(_BACKEND_DIR, env_path)
    return _DEFAULT_DB_PATH


def set_db_path_for_testing(db_path: Optional[str]) -> None:
    """Overrides the SQLite DB path (primarily for isolated unit tests) and initializes schema."""
    global _CUSTOM_DB_PATH
    _CUSTOM_DB_PATH = db_path
    init_db()


@contextmanager
def _connect():
    path = get_db_path()
    if path != ":memory:":
        os.makedirs(os.path.dirname(path), exist_ok=True)
    conn = sqlite3.connect(path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Creates durable SQLite tables if they do not exist and seeds default goal definitions (zero progress)."""
    with _DB_LOCK:
        with _connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS community_reports (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    report_id TEXT NOT NULL UNIQUE,
                    city TEXT NOT NULL,
                    locality TEXT NOT NULL,
                    hazard_type TEXT NOT NULL,
                    description TEXT NOT NULL,
                    has_photo INTEGER NOT NULL DEFAULT 0,
                    timestamp TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'UNVERIFIED'
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS sustainability_actions (
                    id TEXT PRIMARY KEY,
                    category TEXT NOT NULL,
                    action_type TEXT NOT NULL,
                    title TEXT NOT NULL,
                    target_frequency TEXT NOT NULL,
                    state TEXT NOT NULL,
                    metrics_json TEXT NOT NULL,
                    committed_at TEXT,
                    completed_at TEXT,
                    evidence_id TEXT,
                    evidence_summary TEXT,
                    verification_score REAL,
                    verification_notes TEXT,
                    created_seq INTEGER
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS sustainability_goals (
                    id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    category TEXT NOT NULL,
                    metric_target REAL NOT NULL,
                    metric_unit TEXT NOT NULL,
                    timeframe TEXT NOT NULL,
                    current_value REAL NOT NULL DEFAULT 0.0,
                    status TEXT NOT NULL DEFAULT 'IN_PROGRESS'
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS feedback_submissions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    reference_id TEXT NOT NULL UNIQUE,
                    username TEXT NOT NULL,
                    email TEXT NOT NULL,
                    phone TEXT,
                    category TEXT NOT NULL,
                    message TEXT NOT NULL,
                    word_count INTEGER NOT NULL,
                    recipient_email TEXT NOT NULL,
                    submitted_at TEXT NOT NULL,
                    delivery_status TEXT NOT NULL
                )
                """
            )
            goal_count = conn.execute("SELECT COUNT(*) FROM sustainability_goals").fetchone()[0]
            if goal_count == 0:
                for g in DEFAULT_SUSTAINABILITY_GOALS:
                    conn.execute(
                        """
                        INSERT INTO sustainability_goals
                        (id, title, category, metric_target, metric_unit, timeframe, current_value, status)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            g["id"],
                            g["title"],
                            g["category"],
                            g["metric_target"],
                            g["metric_unit"],
                            g["timeframe"],
                            0.0,
                            "IN_PROGRESS",
                        ),
                    )


# ------------------------------------------------------------------
# Community Reports CRUD
# ------------------------------------------------------------------
def insert_community_report(entry: Dict[str, Any]) -> None:
    init_db()
    with _DB_LOCK:
        with _connect() as conn:
            conn.execute(
                """
                INSERT INTO community_reports
                (report_id, city, locality, hazard_type, description, has_photo, timestamp, status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    entry["report_id"],
                    entry["city"],
                    entry["locality"],
                    entry["hazard_type"],
                    entry["description"],
                    1 if entry.get("has_photo") else 0,
                    entry["timestamp"],
                    entry.get("status", "UNVERIFIED"),
                ),
            )


def list_community_reports_by_city(city: str) -> List[Dict[str, Any]]:
    init_db()
    target = city.strip().lower()
    with _DB_LOCK:
        with _connect() as conn:
            rows = conn.execute(
                """
                SELECT report_id, city, locality, hazard_type, description, has_photo, timestamp, status
                FROM community_reports
                WHERE LOWER(TRIM(city)) = ?
                ORDER BY id DESC
                """,
                (target,),
            ).fetchall()
    return [
        {
            "report_id": r["report_id"],
            "city": r["city"],
            "locality": r["locality"],
            "hazard_type": r["hazard_type"],
            "description": r["description"],
            "has_photo": bool(r["has_photo"]),
            "timestamp": r["timestamp"],
            "status": r["status"],
        }
        for r in rows
    ]


# ------------------------------------------------------------------
# Sustainability Actions & Goals CRUD
# ------------------------------------------------------------------
def insert_sustainability_action(action: Dict[str, Any]) -> None:
    init_db()
    with _DB_LOCK:
        with _connect() as conn:
            next_seq = conn.execute(
                "SELECT COALESCE(MAX(created_seq), 0) + 1 FROM sustainability_actions"
            ).fetchone()[0]
            conn.execute(
                """
                INSERT INTO sustainability_actions
                (id, category, action_type, title, target_frequency, state, metrics_json,
                 committed_at, completed_at, evidence_id, evidence_summary,
                 verification_score, verification_notes, created_seq)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    action["id"],
                    action["category"],
                    action["action_type"],
                    action["title"],
                    action["target_frequency"],
                    action["state"],
                    json.dumps(action["metrics"]),
                    action.get("committed_at"),
                    action.get("completed_at"),
                    action.get("evidence_id"),
                    action.get("evidence_summary"),
                    action.get("verification_score"),
                    action.get("verification_notes"),
                    next_seq,
                ),
            )


def get_sustainability_action(action_id: str) -> Optional[Dict[str, Any]]:
    init_db()
    with _DB_LOCK:
        with _connect() as conn:
            r = conn.execute(
                "SELECT * FROM sustainability_actions WHERE id = ?",
                (action_id,),
            ).fetchone()
    if not r:
        return None
    return _row_to_action(r)


def update_sustainability_action(action: Dict[str, Any]) -> None:
    init_db()
    with _DB_LOCK:
        with _connect() as conn:
            conn.execute(
                """
                UPDATE sustainability_actions
                SET state = ?, completed_at = ?, evidence_id = ?, evidence_summary = ?,
                    verification_score = ?, verification_notes = ?
                WHERE id = ?
                """,
                (
                    action["state"],
                    action.get("completed_at"),
                    action.get("evidence_id"),
                    action.get("evidence_summary"),
                    action.get("verification_score"),
                    action.get("verification_notes"),
                    action["id"],
                ),
            )


def list_sustainability_actions() -> List[Dict[str, Any]]:
    init_db()
    with _DB_LOCK:
        with _connect() as conn:
            rows = conn.execute(
                "SELECT * FROM sustainability_actions ORDER BY created_seq DESC"
            ).fetchall()
    return [_row_to_action(r) for r in rows]


def list_sustainability_goals() -> List[Dict[str, Any]]:
    init_db()
    with _DB_LOCK:
        with _connect() as conn:
            rows = conn.execute("SELECT * FROM sustainability_goals ORDER BY id ASC").fetchall()
    return [dict(r) for r in rows]


def _row_to_action(r: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": r["id"],
        "category": r["category"],
        "action_type": r["action_type"],
        "title": r["title"],
        "target_frequency": r["target_frequency"],
        "state": r["state"],
        "metrics": json.loads(r["metrics_json"]),
        "committed_at": r["committed_at"],
        "completed_at": r["completed_at"],
        "evidence_id": r["evidence_id"],
        "evidence_summary": r["evidence_summary"],
        "verification_score": r["verification_score"],
        "verification_notes": r["verification_notes"],
    }


# ------------------------------------------------------------------
# Feedback Submissions CRUD
# ------------------------------------------------------------------
def insert_feedback_submission(record: Dict[str, Any]) -> None:
    init_db()
    with _DB_LOCK:
        with _connect() as conn:
            conn.execute(
                """
                INSERT INTO feedback_submissions
                (reference_id, username, email, phone, category, message, word_count,
                 recipient_email, submitted_at, delivery_status)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    record["reference_id"],
                    record["username"],
                    record["email"],
                    record.get("phone"),
                    record["category"],
                    record["message"],
                    record["word_count"],
                    record["recipient_email"],
                    record["submitted_at"],
                    record["delivery_status"],
                ),
            )


def list_feedback_submissions() -> List[Dict[str, Any]]:
    init_db()
    with _DB_LOCK:
        with _connect() as conn:
            rows = conn.execute(
                "SELECT * FROM feedback_submissions ORDER BY id DESC"
            ).fetchall()
    return [dict(r) for r in rows]
