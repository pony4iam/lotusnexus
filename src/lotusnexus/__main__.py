"""STRIPPED"""

import os

import uvicorn

from lotusnexus.app import create_app

database_url = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://user:pass@localhost:5432/lotusnexus",
)

app = create_app(database_url=database_url)

if __name__ == "__main__":
    uvicorn.run(
        "lotusnexus.__main__:app",
        host=os.getenv("HOST", "0.0.0.0"),
        port=int(os.getenv("PORT", "8000")),
    )
