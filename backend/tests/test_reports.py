def test_dashboard_stats(client, auth_headers):
    resp = client.get("/api/reports/dashboard-stats", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "total_leads" in data
    assert "leads_today" in data
    assert "leads_this_week" in data
    assert "active_follow_ups" in data
    assert "enrolled_total" in data
    # All values should be non-negative integers
    for v in data.values():
        assert isinstance(v, int)
        assert v >= 0


def test_weekly_report(client, auth_headers):
    resp = client.get("/api/reports/weekly", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "week_start" in data
    assert "week_end" in data
    assert "status_breakdown" in data
    assert isinstance(data["status_breakdown"], dict)
