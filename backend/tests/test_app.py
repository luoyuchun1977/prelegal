import sqlite3
from contextlib import closing

import pytest
from fastapi.testclient import TestClient

from app.database import count_users
from app.main import create_app


@pytest.fixture
def database_path(tmp_path):
    return tmp_path / "test.db"


@pytest.fixture
def app(tmp_path, database_path):
    frontend_dir = tmp_path / "out"
    (frontend_dir / "platform").mkdir(parents=True)
    (frontend_dir / "index.html").write_text("login page")
    (frontend_dir / "platform" / "index.html").write_text("platform page")
    (frontend_dir / "404.html").write_text("not found page")
    return create_app(database_path, frontend_dir)


@pytest.fixture
def client(app):
    with TestClient(app, raise_server_exceptions=False) as client:
        yield client


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_health_fails_without_users_table(client, database_path):
    with closing(sqlite3.connect(database_path)) as connection:
        connection.execute("DROP TABLE users")
    assert client.get("/api/health").status_code == 500


def test_restart_resets_database(app, database_path):
    with TestClient(app):
        with closing(sqlite3.connect(database_path)) as connection, connection:
            connection.execute("INSERT INTO users (email, password_hash) VALUES ('a', 'b')")
        assert count_users(database_path) == 1
    with TestClient(app):
        assert count_users(database_path) == 0


@pytest.mark.parametrize(
    ("path", "text"), [("/", "login page"), ("/platform/", "platform page")]
)
def test_serves_frontend_pages(client, path, text):
    response = client.get(path)
    assert response.status_code == 200
    assert response.text == text


def test_adds_trailing_slash(client):
    response = client.get("/platform", follow_redirects=False)
    assert response.is_redirect
    assert response.headers["location"].endswith("/platform/")


def test_unknown_page_shows_not_found_page(client):
    response = client.get("/nope")
    assert response.status_code == 404
    assert response.text == "not found page"
