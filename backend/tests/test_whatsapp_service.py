import asyncio
from unittest.mock import patch

from app.config import settings
from app.services.whatsapp_service import WhatsAppService


class FakeResponse:
    def raise_for_status(self):
        pass

    def json(self):
        return {"messages": [{"id": "wamid_test"}]}


class FakeAsyncClient:
    def __init__(self, **kwargs):
        self.calls = []

    async def __aenter__(self):
        return self

    async def __aexit__(self, *args):
        return False

    async def get(self, url, **kwargs):
        self.calls.append(("get", url, kwargs))
        return FakeResponse()

    async def post(self, url, **kwargs):
        self.calls.append(("post", url, kwargs))
        return FakeResponse()


def test_send_text_uses_meta_graph_api():
    client = FakeAsyncClient()
    service = WhatsAppService("access-token", "123456")

    with patch("app.services.whatsapp_service.httpx.AsyncClient", return_value=client):
        response = asyncio.run(service.send_text("15550100000", "Hello"))

    method, url, kwargs = client.calls[0]
    assert method == "post"
    assert url == f"https://graph.facebook.com/{settings.META_GRAPH_API_VERSION}/123456/messages"
    assert kwargs["headers"]["Authorization"] == "Bearer access-token"
    assert kwargs["json"]["text"]["body"] == "Hello"
    assert response["messages"][0]["id"] == "wamid_test"


def test_send_template_sends_body_parameters():
    client = FakeAsyncClient()
    service = WhatsAppService("access-token", "123456")

    with patch("app.services.whatsapp_service.httpx.AsyncClient", return_value=client):
        asyncio.run(
            service.send_template(
                "15550100000",
                "coachflow_followup",
                "en",
                ["Apex Academy", "Checking in"],
            )
        )

    _, url, kwargs = client.calls[0]
    assert url.endswith("/123456/messages")
    assert kwargs["json"]["template"] == {
        "name": "coachflow_followup",
        "language": {"code": "en"},
        "components": [{
            "type": "body",
            "parameters": [
                {"type": "text", "text": "Apex Academy"},
                {"type": "text", "text": "Checking in"},
            ],
        }],
    }


def test_meta_setup_calls_use_graph_api():
    client = FakeAsyncClient()
    service = WhatsAppService("access-token", "123456")

    with patch("app.services.whatsapp_service.httpx.AsyncClient", return_value=client):
        asyncio.run(service.verify_credentials())
        asyncio.run(service.subscribe_app("654321"))

    assert client.calls[0][0:2] == (
        "get",
        f"https://graph.facebook.com/{settings.META_GRAPH_API_VERSION}/123456",
    )
    assert client.calls[1][0:2] == (
        "post",
        f"https://graph.facebook.com/{settings.META_GRAPH_API_VERSION}/654321/subscribed_apps",
    )
