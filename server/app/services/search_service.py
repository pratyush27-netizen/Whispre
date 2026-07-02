import asyncio
import logging
from typing import Any, List, Optional

from pinecone import Pinecone, ServerlessSpec
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import Entry

logger = logging.getLogger(__name__)

_INDEX_INITIALIZED = False


def _get_pinecone_index():
    global _INDEX_INITIALIZED
    if not settings.pinecone_api_key or settings.pinecone_api_key == "your-pinecone-api-key":
        return None
    pc = Pinecone(api_key=settings.pinecone_api_key)
    if not _INDEX_INITIALIZED:
        if settings.pinecone_index_name not in pc.list_indexes().names():
            pc.create_index(
                name=settings.pinecone_index_name,
                dimension=768,
                metric="cosine",
                spec=ServerlessSpec(cloud="aws", region="us-east-1"),
            )
            logger.info("Created Pinecone index '%s'", settings.pinecone_index_name)
        _INDEX_INITIALIZED = True
    return pc.Index(settings.pinecone_index_name)


def _get_embedding_sync(text: str) -> List[float]:
    from google import genai
    client = genai.Client(api_key=settings.gemini_api_key)
    result = client.models.embed_content(
        model="models/gemini-embedding-2",
        contents=text,
        config={"outputDimensionality": 768},
    )
    return result.embeddings[0].values


async def get_embedding(text: str) -> List[float]:
    return await asyncio.to_thread(_get_embedding_sync, text)


async def index_entry(entry: Entry) -> None:
    index = _get_pinecone_index()
    if index is None:
        return

    text = entry.ai_summary or entry.transcription or ""
    if entry.mood:
        text += f"\nMood: {entry.mood}"
    if entry.tags:
        text += f"\nTags: {', '.join(entry.tags)}"
    text += f"\nDate: {entry.entry_date}"
    text = text[:2048]

    try:
        embedding = await get_embedding(text)
    except Exception as e:
        logger.error("Failed to get embedding for entry %s: %s", entry.id, e)
        return

    try:
        index.upsert(vectors=[{
            "id": entry.id,
            "values": embedding,
            "metadata": {
                "user_id": entry.user_id,
                "entry_id": entry.id,
                "entry_date": entry.entry_date,
                "mood": entry.mood or "",
                "tags": entry.tags or [],
            },
        }])
        logger.info("Indexed entry %s in Pinecone", entry.id)
    except Exception as e:
        logger.error("Failed to index entry %s in Pinecone: %s", entry.id, e)


async def search_entries(
    query: str,
    user_id: str,
    db: AsyncSession,
    top_k: int = 5,
) -> tuple[List[Entry], dict[str, float]]:
    index = _get_pinecone_index()
    if index is None:
        return [], {}

    embedding = await get_embedding(query)
    try:
        results = index.query(
            vector=embedding,
            filter={"user_id": {"$eq": user_id}},
            top_k=top_k,
            include_metadata=True,
        )
    except Exception as e:
        logger.error("Pinecone query failed: %s", e)
        return [], {}

    if not results.matches:
        return [], {}

    scores = {m.id: round(m.score or 0, 3) for m in results.matches}
    entry_ids = list(scores.keys())
    result = await db.execute(
        select(Entry).where(Entry.id.in_(entry_ids))
    )
    entries = list(result.scalars().all())
    entries.sort(key=lambda e: scores.get(e.id, 0), reverse=True)
    return entries, scores


MAX_CONTEXT_ENTRIES = 10
MAX_CONTEXT_CHARS = 8000


def _build_entry_card(e: Entry, index: int, score: float = 0) -> str:
    parts = [f"Entry {index} — {e.entry_date}"]
    if score:
        parts.append(f"Relevance: {score}")
    if e.mood:
        parts.append(f"Mood: {e.mood}")
    if e.tags:
        parts.append(f"Tags: {', '.join(e.tags[:3])}")
    summary = (e.ai_summary or "").strip()
    if summary:
        parts.append(f"Summary: {summary}")
    return " | ".join(parts)


async def answer_question(
    query: str,
    user_id: str,
    db: AsyncSession,
    display_name: Optional[str] = None,
) -> dict[str, Any]:
    from app.models import SearchLog
    from app.repositories.analytics_repo import create_search_log
    from google import genai

    import time
    start = time.monotonic()

    entries, scores = await search_entries(query, user_id, db, top_k=MAX_CONTEXT_ENTRIES)
    if not entries:
        latency = int((time.monotonic() - start) * 1000)
        log = SearchLog(user_id=user_id, query=query, entries_count=0, latency_ms=latency, success=True)
        await create_search_log(db, log)
        return {
            "answer": "I couldn't find any memories matching your question. Try asking about something else — your recent entries, moods, or specific events.",
            "entries": [],
            "context": "",
            "prompt": "",
        }

    top_score = max(scores.values()) if scores else 0
    threshold = top_score / 2

    filtered = [(e, scores.get(e.id, 0)) for e in entries if scores.get(e.id, 0) >= threshold]
    filtered.sort(key=lambda x: x[1], reverse=True)

    context_parts = []
    char_budget = MAX_CONTEXT_CHARS
    for i, (e, score) in enumerate(filtered, 1):
        card = _build_entry_card(e, i, score)
        if len(card) > char_budget and context_parts:
            break
        context_parts.append(card)
        char_budget -= len(card)

    context = "\n\n".join(context_parts)
    name = display_name or "there"

    prompt = (
        "You are MyDiary, a warm, empathetic diary assistant. "
        f"The user's name is {name}.\n\n"
        f"The user asked: \"{query}\"\n\n"
        f"Here are the most relevant entries from their diary:\n\n{context}\n\n"
        "Answer in 2-4 warm, personal sentences. "
        "Reference dates and moods where relevant. "
        "If the entries lack enough detail, say so gently. "
        "NEVER quote or reproduce any transcription text verbatim."
    )

    def _call_llm() -> str:
        client = genai.Client(api_key=settings.gemini_api_key)
        response = client.models.generate_content(
            model="gemini-flash-lite-latest",
            contents=prompt,
        )
        return response.text

    answer = "I found some relevant entries but couldn't generate a response. Please try again."
    success = True
    try:
        answer = await asyncio.to_thread(_call_llm)
    except Exception as e:
        logger.error("Gemini answer generation failed: %s", e)
        success = False

    latency = int((time.monotonic() - start) * 1000)
    log = SearchLog(
        user_id=user_id,
        query=query,
        answer=answer,
        context=context,
        entries_count=len(entries),
        latency_ms=latency,
        success=success,
    )
    await create_search_log(db, log)

    filtered_ids = {e.id for e, _ in filtered}
    entry_data = [
        {
            "id": e.id,
            "entry_date": e.entry_date,
            "transcription": e.transcription,
            "translation": e.translation,
            "ai_summary": e.ai_summary,
            "mood": e.mood,
            "tags": e.tags,
            "language_code": e.language_code,
            "language_name": e.language_name,
            "status": e.status,
            "created_at": e.created_at.isoformat() if e.created_at else None,
            "relevance_score": scores.get(e.id, 0),
        }
        for e, _ in filtered
    ]

    return {"answer": answer, "entries": entry_data, "context": context, "prompt": prompt}
