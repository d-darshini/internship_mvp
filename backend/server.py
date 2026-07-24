"""
Supervisor entry point — re-exports the ICSSIT inference FastAPI app so the
preview environment can run it as `uvicorn server:app --port 8001`.

For local VS Code workflow, use `uvicorn inference_server:app --port 8000`
(see README.md).
"""
from inference_server import app  # noqa: F401
