"""Prepare ignored local camera environment files; never prints credentials."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
from urllib.parse import urlsplit

from cryptography.fernet import Fernet
from dotenv import dotenv_values, set_key


ROOT = Path(__file__).resolve().parent.parent


def server_key(project_ref):
    executable = shutil.which("npx.cmd") or shutil.which("npx")
    if not executable:
        return None
    result = subprocess.run([executable, "--yes", "supabase", "projects", "api-keys",
                             f"--remote={project_ref}", "--reveal", "--output", "json"],
                            cwd=ROOT, capture_output=True, text=True, timeout=60)
    if result.returncode:
        return None
    try:
        data = json.loads(result.stdout)
        if isinstance(data, dict):
            data = data.get("data", data.get("api_keys", data.get("result", [])))
        for item in data:
            if item.get("name") == "service_role":
                key = item.get("api_key") or item.get("key")
                if key and key.startswith("eyJ"):
                    return key
    except (ValueError, TypeError, AttributeError):
        return None
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--from-linked-project", action="store_true", help="Read the server key with the authenticated Supabase CLI")
    args = parser.parse_args()
    frontend_path, backend_path = ROOT / "frontend/.env.local", ROOT / "backend/.env"
    frontend, backend = dotenv_values(frontend_path), dotenv_values(backend_path)
    url = backend.get("SUPABASE_URL") or frontend.get("NEXT_PUBLIC_SUPABASE_URL")
    public = backend.get("SUPABASE_PUBLISHABLE_KEY") or frontend.get("NEXT_PUBLIC_SUPABASE_ANON_KEY")
    service = backend.get("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if args.from_linked_project and not service and url:
        service = server_key(urlsplit(url).hostname.split(".")[0])
    values = {"SUPABASE_URL": url, "SUPABASE_PUBLISHABLE_KEY": public,
              "SUPABASE_SERVICE_ROLE_KEY": service,
              "CAMERA_SOURCE_KEY": backend.get("CAMERA_SOURCE_KEY") or Fernet.generate_key().decode()}
    for name, value in values.items():
        if value and not backend.get(name):
            set_key(backend_path, name, value)
    if not frontend.get("CAMERA_API_URL"):
        set_key(frontend_path, "CAMERA_API_URL", "http://127.0.0.1:8000")
    print("Local camera environment prepared. Encryption key is preserved on subsequent runs.")
    print("Supabase configuration:", "ready" if all(values.values()) else "requires SUPABASE_SERVICE_ROLE_KEY in backend/.env")


if __name__ == "__main__":
    main()
