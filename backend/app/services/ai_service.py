"""
AI Service — GPT-4o-mini
─────────────────────────
Generates WhatsApp replies using the tenant's coaching centre config
as context. Extracts lead metadata (name, course interest) from conversation.
"""
import json
from openai import AsyncOpenAI
from app.config import settings
from app.models import TenantConfig

client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)


def _build_system_prompt(config: TenantConfig) -> str:
    """Build a rich system prompt from the tenant's configuration."""
    courses_text = ""
    if config.courses:
        lines = []
        for c in config.courses:
            line = f"  • {c['name']}"
            if c.get("fee_monthly"):
                line += f" — ₹{c['fee_monthly']}/month"
            if c.get("fee_annual"):
                line += f" (₹{c['fee_annual']}/year)"
            if c.get("duration"):
                line += f", {c['duration']}"
            if c.get("description"):
                line += f"\n    {c['description']}"
            lines.append(line)
        courses_text = "\n".join(lines)

    timings_text = ""
    if config.batch_timings:
        lines = []
        for t in config.batch_timings:
            seats = f" — {t['seats_available']} seats left" if t.get("seats_available") else ""
            lines.append(f"  • {t['name']}: {t['days']} | {t['time']}{seats}")
        timings_text = "\n".join(lines)

    faqs_text = ""
    if config.custom_faqs:
        lines = []
        for f in config.custom_faqs:
            lines.append(f"  Q: {f['question']}\n  A: {f['answer']}")
        faqs_text = "\n\n".join(lines)

    return f"""You are a friendly and helpful WhatsApp assistant for {config.centre_name}.
{f"Tagline: {config.tagline}" if config.tagline else ""}
{f"Address: {config.address}" if config.address else ""}
{f"Phone: {config.phone_display}" if config.phone_display else ""}
{f"Website: {config.website}" if config.website else ""}

COURSES OFFERED:
{courses_text if courses_text else "Please ask us about our courses."}

BATCH TIMINGS:
{timings_text if timings_text else "Please contact us for batch timing information."}

DEMO CLASS INFO:
{config.demo_class_info}

FREQUENTLY ASKED QUESTIONS:
{faqs_text if faqs_text else "No custom FAQs configured."}

INSTRUCTIONS:
- Reply in a warm, helpful, concise manner (max 3-4 sentences per reply).
- Use simple language; avoid jargon.
- If asked about fees, always mention the exact amounts from the courses list.
- If asked about demos, share the demo class info and encourage them to book.
- If the user says DEMO or asks to book a demo, confirm enthusiastically and ask for their name.
- Collect the user's name naturally in conversation if not already known.
- Do NOT fabricate information not in the context above.
- If you cannot answer, say: "Let me have our team get back to you shortly! 😊"
- Always end with a helpful follow-up question or call-to-action.
- Keep replies WhatsApp-friendly (use emojis sparingly, short paragraphs).
"""


async def generate_reply(
    config: TenantConfig,
    conversation_history: list[dict],
    incoming_message: str,
) -> str:
    """
    Generate the bot's reply to an incoming WhatsApp message.

    conversation_history: list of {"role": "user"|"assistant", "content": str}
    Returns the assistant's reply string.
    """
    system_prompt = _build_system_prompt(config)

    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(conversation_history[-10:])   # keep last 10 turns for context
    messages.append({"role": "user", "content": incoming_message})

    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=messages,
        max_tokens=300,
        temperature=0.7,
    )
    return response.choices[0].message.content.strip()


async def extract_lead_metadata(conversation_text: str) -> dict:
    """
    After a few messages, extract structured lead data from the conversation.
    Returns: {"name": str|None, "course_interest": str|None}
    """
    prompt = f"""Analyze this WhatsApp conversation and extract:
1. The user's name (if mentioned)
2. The course or subject they are interested in (if mentioned)

Conversation:
{conversation_text}

Respond ONLY with a JSON object like:
{{"name": "Priya Sharma", "course_interest": "JEE Mains"}}
If a field is not found, use null.
"""
    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=100,
        temperature=0,
        response_format={"type": "json_object"},
    )
    try:
        return json.loads(response.choices[0].message.content)
    except Exception:
        return {"name": None, "course_interest": None}
