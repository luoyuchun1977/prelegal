import sqlite3
from contextlib import closing

import pytest

from app.database import count_users, create_database

INSERT_USER = "INSERT INTO users (email, password_hash) VALUES (?, 'hash')"


def insert_user(path, email):
    with closing(sqlite3.connect(path)) as connection, connection:
        connection.execute(INSERT_USER, (email,))


def test_creates_empty_users_table(tmp_path):
    path = tmp_path / "test.db"
    create_database(path)
    assert count_users(path) == 0


def test_recreating_removes_existing_users(tmp_path):
    path = tmp_path / "test.db"
    create_database(path)
    insert_user(path, "a@example.com")
    assert count_users(path) == 1
    create_database(path)
    assert count_users(path) == 0


def test_emails_are_unique_ignoring_case(tmp_path):
    path = tmp_path / "test.db"
    create_database(path)
    insert_user(path, "a@example.com")
    with pytest.raises(sqlite3.IntegrityError):
        insert_user(path, "A@Example.com")
