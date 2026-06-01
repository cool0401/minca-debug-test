#!/usr/bin/env python3
"""Cross-platform launcher for the MincaAI debug-test package.

Installs dependencies (if missing), then starts the FastAPI backend on
:8000 and the Vite dev server on :5173. Streams both logs to stdout with
a service prefix. Ctrl+C cleanly terminates both.

Requirements (host):
  - Python 3.11+
  - Node 18+ and npm 9+
"""

from __future__ import annotations

import io
import os
import shutil
import signal
import subprocess
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
API_DIR = ROOT / "services" / "vehicle-codifier"
UI_DIR = ROOT / "ui" / "client"

API_PORT = "8000"
UI_PORT = "5173"

IS_WINDOWS = os.name == "nt"

# Force UTF-8 stdout so we don't crash on non-ASCII output from child processes
# on Windows consoles defaulting to cp1252.
if IS_WINDOWS and hasattr(sys.stdout, "buffer"):
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")


def ensure_supported_python() -> None:
    major, minor = sys.version_info[:2]
    if (major, minor) < (3, 11) or (major, minor) > (3, 14):
        print(
            f"This test requires Python 3.11 through 3.14. You are running "
            f"Python {major}.{minor}. Please switch and re-run.",
            file=sys.stderr,
        )
        sys.exit(1)
    if (major, minor) > (3, 12):
        print(
            f"[warn] Python {major}.{minor} detected. 3.11 or 3.12 is "
            f"recommended for the smoothest setup; 3.13/3.14 is best-effort."
        )


ensure_supported_python()


def log(prefix: str, line: str) -> None:
    sys.stdout.write(f"{prefix} | {line}")
    sys.stdout.flush()


def stream(proc: subprocess.Popen, prefix: str) -> None:
    assert proc.stdout is not None
    for line in iter(proc.stdout.readline, ""):
        if not line:
            break
        log(prefix, line)


def which(cmd: str) -> str | None:
    return shutil.which(cmd)


def ensure_python_deps() -> None:
    print("[setup] installing Python dependencies (pip)...")
    try:
        subprocess.check_call(
            [sys.executable, "-m", "pip", "install", "-q", "-r", "requirements.txt"],
            cwd=API_DIR,
        )
    except subprocess.CalledProcessError as exc:
        print(
            "\n[error] pip install failed.\n"
            "If the failure mentions 'pydantic-core' or 'building wheel ... failed',\n"
            "your Python version may not have a pre-built wheel yet. Try:\n"
            f"  {sys.executable} -m pip install --pre pydantic\n"
            "Then re-run python start.py. If the problem persists, switch to\n"
            "Python 3.11 or 3.12 — both have full wheel coverage.\n",
            file=sys.stderr,
        )
        sys.exit(exc.returncode or 1)


def ensure_node_deps() -> None:
    if (UI_DIR / "node_modules").exists():
        print("[setup] node_modules present, skipping npm install")
        return
    print("[setup] installing Node dependencies (npm install)...")
    npm = "npm.cmd" if IS_WINDOWS else "npm"
    subprocess.check_call([npm, "install"], cwd=UI_DIR)


def start_api() -> subprocess.Popen:
    env = os.environ.copy()
    env["PYTHONUNBUFFERED"] = "1"
    env["PYTHONPATH"] = str(API_DIR / "src")
    cmd = [
        sys.executable,
        "-m",
        "uvicorn",
        "vehicle_codifier.main:app",
        "--host",
        "127.0.0.1",
        "--port",
        API_PORT,
        "--reload",
        "--reload-dir",
        str(API_DIR / "src"),
    ]
    return subprocess.Popen(
        cmd,
        cwd=API_DIR,
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )


def start_ui() -> subprocess.Popen:
    npm = "npm.cmd" if IS_WINDOWS else "npm"
    cmd = [npm, "run", "dev", "--", "--port", UI_PORT, "--strictPort"]
    return subprocess.Popen(
        cmd,
        cwd=UI_DIR,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )


def main() -> int:
    if not which("node") or not which("npm"):
        print("[error] Node + npm are required on PATH (Node 18+).", file=sys.stderr)
        return 1

    ensure_python_deps()
    ensure_node_deps()

    print(f"[setup] starting API   -> http://127.0.0.1:{API_PORT}")
    api = start_api()
    print(f"[setup] starting UI    -> http://127.0.0.1:{UI_PORT}")
    ui = start_ui()

    threading.Thread(target=stream, args=(api, "api"), daemon=True).start()
    threading.Thread(target=stream, args=(ui, "ui "), daemon=True).start()

    print()
    print("=" * 60)
    print(f"  Open http://127.0.0.1:{UI_PORT} in your browser")
    print("  Ctrl+C to stop both services")
    print("=" * 60)
    print()

    procs = [api, ui]

    def shutdown(*_: object) -> None:
        print("\n[shutdown] terminating services...")
        for p in procs:
            if p.poll() is None:
                try:
                    p.terminate()
                except Exception:
                    pass
        for p in procs:
            try:
                p.wait(timeout=5)
            except subprocess.TimeoutExpired:
                p.kill()

    signal.signal(signal.SIGINT, lambda *_: (shutdown(), sys.exit(0)))
    if not IS_WINDOWS:
        signal.signal(signal.SIGTERM, lambda *_: (shutdown(), sys.exit(0)))

    try:
        while True:
            for name, p in (("api", api), ("ui", ui)):
                rc = p.poll()
                if rc is not None:
                    print(f"\n[error] {name} exited with code {rc} — shutting down")
                    shutdown()
                    return rc
            time.sleep(0.5)
    except KeyboardInterrupt:
        shutdown()
        return 0


if __name__ == "__main__":
    sys.exit(main())
