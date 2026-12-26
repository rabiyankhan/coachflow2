def test_register(client):
    resp = client.post("/api/auth/register", json={
        "email": "new@example.com",
        "password": "password123",
        "owner_name": "New User",
    })
    assert resp.status_code == 201
    assert "access_token" in resp.json()


def test_register_duplicate_email(client):
    data = {"email": "dup@example.com", "password": "pass1234", "owner_name": "User"}
    client.post("/api/auth/register", json=data)
    resp = client.post("/api/auth/register", json=data)
    assert resp.status_code == 400


def test_login_success(client):
    client.post("/api/auth/register", json={
        "email": "login@example.com", "password": "pass1234", "owner_name": "Login User"
    })
    resp = client.post("/api/auth/login", json={
        "email": "login@example.com", "password": "pass1234"
    })
    assert resp.status_code == 200
    assert "access_token" in resp.json()


def test_login_wrong_password(client):
    client.post("/api/auth/register", json={
        "email": "bad@example.com", "password": "correctpass", "owner_name": "Bad User"
    })
    resp = client.post("/api/auth/login", json={
        "email": "bad@example.com", "password": "wrongpass"
    })
    assert resp.status_code == 401


def test_me(client, auth_headers):
    resp = client.get("/api/auth/me", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["email"] == "test@example.com"
    assert data["subscription_status"] == "trial"
    assert data["meta_connected"] is False


def test_me_no_token(client):
    resp = client.get("/api/auth/me")
    assert resp.status_code == 401
