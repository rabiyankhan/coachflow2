"""CoachFlow local simulator: real webhook, AI and database; no Meta account.

Put this in the backend folder, set OPENAI_API_KEY in .env (OpenAI or OpenRouter key), then:
    uvicorn demo:app --port 8000
Chat: http://localhost:8000/demo
Set DEMO_WEBHOOK_URL to override the local webhook endpoint.
"""
import hashlib, hmac, json, os, time, uuid
from html import escape

# These override .env so the demo never touches your real database.
os.environ["DATABASE_URL"] = "sqlite:///./demo.db"
os.environ["META_APP_SECRET"] = "local-demo-secret"
for key in ("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_PLAN_ID",
            "RAZORPAY_WEBHOOK_SECRET"):
    os.environ.setdefault(key, "unused-in-demo")

import httpx
from openai import AsyncOpenAI
from fastapi import HTTPException
from fastapi.responses import HTMLResponse
from pydantic import BaseModel

from app.main import app
from app.config import settings
from app.services import ai_service
from app.database import SessionLocal, create_tables
from app.models import Lead, Message, Tenant, TenantConfig
from app.services.whatsapp_service import WhatsAppService
from app.utils.security import hash_password

PHONE_ID = "demo-phone-id"
WEBHOOK_URL = os.getenv(
    "DEMO_WEBHOOK_URL",
    "http://127.0.0.1:8000/api/webhook",
)

# An OpenRouter key (sk-or-...) in OPENAI_API_KEY is routed to OpenRouter.
if settings.OPENAI_API_KEY.startswith("sk-or-"):
    ai_service.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY,
                                    base_url="https://openrouter.ai/api/v1")
    _create = ai_service.client.chat.completions.create

    async def _create_openrouter(**kwargs):
        kwargs["model"] = "openrouter/free"
        return await _create(**kwargs)

    ai_service.client.chat.completions.create = _create_openrouter


async def _fake_send(self, *args, **kwargs):
    return {"messages": [{"id": f"sim-{uuid.uuid4().hex}"}]}

# Only outbound delivery to Meta is faked.
WhatsAppService.send_text = _fake_send
WhatsAppService.send_template = _fake_send


def _seed():
    create_tables()
    with SessionLocal() as db:
        if db.query(Tenant).filter(Tenant.meta_phone_number_id == PHONE_ID).first():
            return
        tenant = Tenant(email="demo@example.com", owner_name="Demo Owner",
                        password_hash=hash_password("demo12345"),
                        meta_access_token="simulated",
                        meta_phone_number_id=PHONE_ID)
        db.add(tenant)
        db.flush()
        db.add(TenantConfig(
            tenant_id=tenant.id, centre_name="Bright Path Classes (Demo)",
            courses=[{"name": "JEE Foundation", "fee_monthly": 3500, "duration": "12 months"},
                     {"name": "NEET Crash Course", "fee_monthly": 4000, "duration": "4 months"}],
            batch_timings=[{"name": "Evening", "days": "Mon-Fri", "time": "5-7 PM"},
                           {"name": "Weekend", "days": "Sat-Sun", "time": "9 AM-1 PM"}],
            custom_faqs=[{"question": "Is study material included?",
                          "answer": "Yes, printed notes are included in the fee."}]))
        db.commit()

_seed()

PAGE = """<!doctype html><meta charset="utf-8"><title>CoachFlow simulator</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{margin:0;background:#dfe5e2;font:16px system-ui;display:flex;justify-content:center}
main{width:420px;max-width:100%;height:100vh;display:flex;flex-direction:column;background:#efeae2}
header{background:#075e54;color:#fff;padding:14px}header small{display:block;opacity:.8}
#log{flex:1;overflow:auto;padding:12px}
.m{max-width:80%;margin:6px 0;padding:8px 12px;border-radius:8px;background:#fff;white-space:pre-wrap;width:fit-content}
.me{margin-left:auto;background:#d9fdd3}
form{display:flex;gap:8px;padding:10px}input{flex:1;padding:10px;border:0;border-radius:20px}
button{border:0;border-radius:20px;background:#075e54;color:#fff;padding:0 18px}
</style>
<main><header>Bright Path Classes (Demo)<small>Simulator, not connected to WhatsApp</small></header>
<div id="initial-greeting" hidden>__INITIAL_GREETING__</div>
<div id="log"></div>
<form id="f"><input id="t" placeholder="Type a message" autocomplete="off" required><button>Send</button></form></main>
<script>
const phone = "9199" + String(Date.now()).slice(-8);
const log = document.getElementById("log");
function add(text, cls){const d=document.createElement("div");d.className="m "+cls;d.textContent=text;log.append(d);log.scrollTop=log.scrollHeight;return d}
add(document.getElementById("initial-greeting").textContent, "");
f.onsubmit = async e => {
  e.preventDefault(); const text=t.value; t.value=""; add(text,"me"); const w=add("typing…","");
  try{const r=await fetch("/demo/send",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone,text})});
      const j=await r.json(); w.textContent=r.ok?j.reply:"Error: "+j.detail}
  catch(err){w.textContent="Error: check the terminal"}
};
</script>"""


class Chat(BaseModel):
    phone: str
    text: str


@app.get("/demo", response_class=HTMLResponse)
def demo_page():
    with SessionLocal() as db:
        config = db.query(TenantConfig).join(Tenant).filter(
            Tenant.meta_phone_number_id == PHONE_ID
        ).first()
        if not config:
            raise HTTPException(500, "Demo tenant configuration is missing")
        greeting = config.greeting_message.replace("{centre_name}", config.centre_name)
    return PAGE.replace("__INITIAL_GREETING__", escape(greeting))


@app.post("/demo/send")
async def demo_send(chat: Chat):
    body = json.dumps({"entry": [{"changes": [{"value": {
        "metadata": {"phone_number_id": PHONE_ID},
        "messages": [{"id": f"sim-{uuid.uuid4().hex}", "from": chat.phone,
                      "timestamp": str(int(time.time())), "type": "text",
                      "text": {"body": chat.text}}]}}]}]}).encode()
    sig = "sha256=" + hmac.new(b"local-demo-secret", body, hashlib.sha256).hexdigest()
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            res = await client.post(
                WEBHOOK_URL,
                content=body,
                headers={"X-Hub-Signature-256": sig},
            )
    except httpx.RequestError as exc:
        raise HTTPException(
            502,
            f"Could not reach webhook at {WEBHOOK_URL}. Is the API running?",
        ) from exc
    if res.status_code != 200:
        raise HTTPException(502, "Webhook failed. Check the terminal and your OpenAI key.")
    with SessionLocal() as db:
        msg = (db.query(Message).join(Lead, Message.lead_id == Lead.id)
               .filter(Lead.phone == chat.phone, Message.direction == "outbound")
               .order_by(Message.created_at.desc()).first())
        return {"reply": msg.content if msg else "(no reply generated)"}