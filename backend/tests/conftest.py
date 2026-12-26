import os

# Testler geliştiricinin .env dosyasındaki gerçek anahtarlara bağlı kalmaz.
os.environ["APP_ENV"] = "test"
os.environ["TEST_MODE"] = "true"
os.environ.setdefault(
    "DATABASE_URL", "postgresql+psycopg://mulakat:mulakat_local@localhost:5433/mulakat"
)
