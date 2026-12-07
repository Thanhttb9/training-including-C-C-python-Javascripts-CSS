import os
import re
import json
import sqlite3
import subprocess
import tempfile
from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="APEX 2038 OS Polyglot Engine")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = os.path.join(os.path.dirname(__file__), "apex_state.db")


def init_db():
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS user_state (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)"
        )
        conn.commit()


init_db()


class CodeRunRequest(BaseModel):
    language: str
    code: str
    stdin_data: str = ""


class StateSaveRequest(BaseModel):
    payload: dict


def analyze_static_issues(language: str, code: str) -> list:
    problems = []
    lines = code.splitlines()
    for idx, line in enumerate(lines, start=1):
        stripped = line.strip()
        if language in ("c", "cpp"):
            if "gets(" in stripped:
                problems.append({"line": idx, "severity": "ERROR", "msg": "Hàm gets() bị cấm trong C11/C17 do lỗi tràn bộ đệm. Dùng fgets()."})
            if re.search(r"\bmalloc\s*\(", stripped) and "free(" not in code:
                problems.append({"line": idx, "severity": "WARNING", "msg": "Phát hiện cấp phát động malloc() nhưng chưa thấy giải phóng free()."})
            if re.search(r"\bscanf\s*\(", stripped) and "if" not in stripped and "while" not in stripped:
                problems.append({"line": idx, "severity": "INFO", "msg": "Nên kiểm tra giá trị trả về của scanf() để tránh đọc dữ liệu lỗi."})
        elif language == "python":
            if "eval(" in stripped:
                problems.append({"line": idx, "severity": "WARNING", "msg": "Tránh dùng eval() với dữ liệu đầu vào không tin cậy."})
    return problems


@app.get("/api/health")
def health_check():
    return {"status": "online", "engine": "Python FastAPI + Native GCC/G++ + SQLite"}


@app.post("/api/state")
def save_state(req: StateSaveRequest):
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute(
            "INSERT OR REPLACE INTO user_state (id, payload) VALUES (1, ?)",
            (json.dumps(req.payload, ensure_ascii=False),),
        )
        conn.commit()
    return {"saved": True}


@app.get("/api/state")
def load_state():
    with sqlite3.connect(DB_PATH) as conn:
        row = conn.execute("SELECT payload FROM user_state WHERE id = 1").fetchone()
        if row:
            return {"found": True, "payload": json.loads(row[0])}
    return {"found": False, "payload": {}}


@app.post("/api/compile-run")
def compile_and_run(req: CodeRunRequest):
    problems = analyze_static_issues(req.language, req.code)
    with tempfile.TemporaryDirectory() as tmpdir:
        try:
            if req.language in ("c", "cpp"):
                ext = ".c" if req.language == "c" else ".cpp"
                compiler = "gcc" if req.language == "c" else "g++"
                std_flag = "-std=c17" if req.language == "c" else "-std=c++20"

                src_path = os.path.join(tmpdir, f"main{ext}")
                bin_path = os.path.join(tmpdir, "app_bin")
                input_path = os.path.join(tmpdir, "input.txt")
                output_path = os.path.join(tmpdir, "output.txt")

                with open(src_path, "w", encoding="utf-8") as f:
                    f.write(req.code)
                with open(input_path, "w", encoding="utf-8") as f:
                    f.write(req.stdin_data)

                comp = subprocess.run(
                    [compiler, "-O2", "-Wall", "-Wextra", std_flag, src_path, "-o", bin_path],
                    capture_output=True,
                    text=True,
                    timeout=10,
                )
                if comp.returncode != 0:
                    return {
                        "status": "compile_error",
                        "stderr": comp.stderr,
                        "stdout": "",
                        "file_out": "",
                        "problems": problems,
                    }

                run = subprocess.run(
                    [bin_path],
                    cwd=tmpdir,
                    input=req.stdin_data,
                    capture_output=True,
                    text=True,
                    timeout=5,
                )
                file_out = ""
                if os.path.exists(output_path):
                    with open(output_path, "r", encoding="utf-8") as f:
                        file_out = f.read()

                return {
                    "status": "ok",
                    "stdout": run.stdout,
                    "stderr": run.stderr or comp.stderr,
                    "file_out": file_out,
                    "problems": problems,
                }

            elif req.language == "python":
                src_path = os.path.join(tmpdir, "script.py")
                with open(src_path, "w", encoding="utf-8") as f:
                    f.write(req.code)
                run = subprocess.run(
                    ["python3", src_path],
                    cwd=tmpdir,
                    input=req.stdin_data,
                    capture_output=True,
                    text=True,
                    timeout=10,
                )
                return {
                    "status": "ok",
                    "stdout": run.stdout,
                    "stderr": run.stderr,
                    "file_out": "",
                    "problems": problems,
                }

            return {
                "status": "simulator",
                "stdout": "Chạy trên bộ mô phỏng trình duyệt (Cài iverilog trên macOS để biên dịch RTL trực tiếp).",
                "stderr": "",
                "file_out": "",
                "problems": problems,
            }

        except subprocess.TimeoutExpired:
            return {
                "status": "timeout",
                "stderr": "Time Limit Exceeded (Quá 5 giây thực thi).",
                "stdout": "",
                "file_out": "",
                "problems": problems,
            }
