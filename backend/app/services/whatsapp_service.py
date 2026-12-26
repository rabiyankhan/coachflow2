"""Meta WhatsApp Cloud API client."""
import httpx

from app.config import settings


class WhatsAppService:
    def __init__(self, access_token: str, phone_number_id: str):
        self.phone_number_id = phone_number_id
        self.base_url = (
            f"https://graph.facebook.com/{settings.META_GRAPH_API_VERSION}"
        )
        self.headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
        }

    async def verify_credentials(self) -> dict:
        """Validate the token and retrieve the registered WhatsApp number."""
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.get(
                f"{self.base_url}/{self.phone_number_id}",
                headers=self.headers,
                params={"fields": "display_phone_number"},
            )
            response.raise_for_status()
            return response.json()

    async def subscribe_app(self, waba_id: str) -> dict:
        """Subscribe the configured Meta app to this WhatsApp Business Account."""
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(
                f"{self.base_url}/{waba_id}/subscribed_apps",
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()

    async def send_text(self, to: str, message: str) -> dict:
        """Send a free-form reply during the WhatsApp customer-service window."""
        payload = {
            "messaging_product": "whatsapp",
            "recipient_type": "individual",
            "to": to,
            "type": "text",
            "text": {"body": message},
        }
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(
                f"{self.base_url}/{self.phone_number_id}/messages",
                headers=self.headers,
                json=payload,
            )
            response.raise_for_status()
            return response.json()

    async def send_template(
        self,
        to: str,
        template_name: str,
        language_code: str,
        body_parameters: list[str],
    ) -> dict:
        """Send an approved template, including outside the customer-service window."""
        payload = {
            "messaging_product": "whatsapp",
            "to": to,
            "type": "template",
            "template": {
                "name": template_name,
                "language": {"code": language_code},
                "components": [
                    {
                        "type": "body",
                        "parameters": [
                            {"type": "text", "text": value}
                            for value in body_parameters
                        ],
                    }
                ],
            },
        }
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(
                f"{self.base_url}/{self.phone_number_id}/messages",
                headers=self.headers,
                json=payload,
            )
            response.raise_for_status()
            return response.json()


def get_whatsapp_service(access_token: str, phone_number_id: str) -> WhatsAppService:
    return WhatsAppService(access_token, phone_number_id)
