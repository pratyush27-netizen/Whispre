"""
Heavy end-to-end pipeline test.
Creates sample entries → indexes to Pinecone → runs search queries → validates results.

Usage: pipenv run python test_pipeline.py
"""
import asyncio
import dotenv
import json
import os
import sys
import time
import uuid
from datetime import datetime, timezone

# Set these via .env file — do NOT hardcode secrets
os.environ.setdefault("PINECONE_API_KEY", "")
os.environ.setdefault("GEMINI_API_KEY", "")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.config import settings
from app.database import async_session_factory
from app.models import Entry, SearchLog, User
from app.repositories.analytics_repo import create_search_log
from app.repositories import entry_repo
from app.services.auth_service import hash_password
from app.services.search_service import answer_question, index_entry, search_entries

SAMPLE_ENTRIES = [
    {"transcription": "I got promoted today! My manager said I did an excellent job on the project.", "summary": "Received a promotion at work after successful project completion.", "mood": "Joyful", "tags": ["Career", "Celebration", "Success"]},
    {"transcription": "Feeling really sick today, couldn't focus on work at all. Took a half day.", "summary": "Felt unwell and struggled to work, took rest at home.", "mood": "Unwell", "tags": ["Health", "Work", "Leisure"]},
    {"transcription": "Finally bought my dream bike! A beautiful Royal Enfield. Can't wait to ride it.", "summary": "Purchased a dream motorcycle and looking forward to adventures.", "mood": "Excited", "tags": ["achievement", "hobby", "adventure"]},
    {"transcription": "Planning a road trip from Bangalore to Pondicherry with my best friend. First time seeing the ocean!", "summary": "Planning a bike trip to Pondicherry with a friend, excited for first ocean view.", "mood": "Excited", "tags": ["Travel", "Adventure", "Friendship"]},
    {"transcription": "Had the most amazing pasta in Pondicherry today. The French colony is beautiful.", "summary": "Enjoyed a beautiful day in Pondicherry exploring French colonies and cuisine.", "mood": "Joyful", "tags": ["Travel", "Food", "Adventure"]},
    {"transcription": "My new MacBook Pro M4 arrived today. The screen is incredibly smooth and fast.", "summary": "Enjoying the new MacBook M4 Pro, feeling enthusiastic about creating projects.", "mood": "Excited", "tags": ["Technology", "Gadgets", "Productivity"]},
    {"transcription": "Watched Fight Club today. Amazing how a good character can be influenced negatively.", "summary": "Watched Fight Club and reflected on character influence.", "mood": "Relaxed", "tags": ["Movies", "Leisure", "Reflection"]},
    {"transcription": "Got a new raincoat and ordered a lavender cropped shirt. Hope the quality is good.", "summary": "Excited about new fashion purchases including a raincoat and cropped shirt.", "mood": "Happy", "tags": ["Shopping", "Fashion", "Excitement"]},
    {"transcription": "Planning to move to Canada permanently in November 2026. Want to build a good life there.", "summary": "Planning permanent relocation to Canada with goals of prosperity including owning a BMW.", "mood": "Optimistic", "tags": ["Future", "Relocation", "Goals"]},
    {"transcription": "Had a really tough day at work. My project got delayed and my boss was upset.", "summary": "Faced challenges at work with project delays and manager disappointment.", "mood": "Sad", "tags": ["Work", "Stress", "Frustration"]},
    {"transcription": "Went for a long walk in the park today. The weather was perfect and I saw a family of ducks.", "summary": "Enjoyed a peaceful walk in the park, observing wildlife.", "mood": "Peaceful", "tags": ["Nature", "Wellness", "Reflection"]},
    {"transcription": "My girlfriend and I had our first anniversary dinner. She got me a wonderful gift.", "summary": "Celebrated first anniversary with a special dinner and gift exchange.", "mood": "Loved", "tags": ["Relationship", "Celebration", "Romance"]},
    {"transcription": "Just finished reading 'Atomic Habits'. Already started implementing small changes.", "summary": "Reading Atomic Habits and applying small habit changes for self-improvement.", "mood": "Motivated", "tags": ["Books", "Self-improvement", "Goals"]},
    {"transcription": "Can't sleep at all tonight. Too much on my mind about the move to Canada.", "summary": "Struggling with insomnia due to anxiety about the upcoming relocation.", "mood": "Anxious", "tags": ["Health", "Stress", "Future"]},
    {"transcription": "Started learning to cook Indian food today. Made decent butter chicken!", "summary": "Learned to cook butter chicken for the first time with good results.", "mood": "Proud", "tags": ["Cooking", "Learning", "Achievement"]},
    {"transcription": "My dog Max is sick. Took him to the vet and he needs surgery. Worried about him.", "summary": "Dog Max is unwell and needs surgery, feeling worried about his health.", "mood": "Worried", "tags": ["Pets", "Health", "Family"]},
    {"transcription": "Finally finished my 30-day meditation challenge. Feel much more centered.", "summary": "Completed a 30-day meditation challenge, feeling more balanced and mindful.", "mood": "Accomplished", "tags": ["Wellness", "Meditation", "Growth"]},
    {"transcription": "Today I helped a stranger who fell down on the street. Felt good to help someone.", "summary": "Helped a stranger in need and felt a sense of purpose and kindness.", "mood": "Grateful", "tags": ["Kindness", "Community", "Reflection"]},
    {"transcription": "Got into an argument with my roommate about cleaning. Now the atmosphere is awkward.", "summary": "Had a conflict with roommate over chores, leading to an uncomfortable atmosphere.", "mood": "Frustrated", "tags": ["Relationship", "Conflict", "Home"]},
    {"transcription": "My startup pitch got accepted for a major accelerator program! This changes everything.", "summary": "Startup pitch accepted into a major accelerator, a transformative career moment.", "mood": "Ecstatic", "tags": ["Career", "Success", "Entrepreneurship"]},
]

SEARCH_QUERIES = [
    "what excites me",
    "times I felt joyful",
    "when was I sad",
    "what am I anxious about",
    "tell me about my career achievements",
    "what food experiences have I had",
    "how do I feel about moving",
    "tell me about my hobbies",
    "moments of peace and relaxation",
    "what makes me proud",
]


async def create_test_user(db) -> tuple[str, str]:
    """Create a dedicated test user and return (user_id, token)."""
    email = f"pipeline-test-{uuid.uuid4().hex[:8]}@test.com"
    password = "test123"
    from app.services import auth_service
    user = User(
        id=str(uuid.uuid4()),
        email=email,
        password_hash=auth_service.hash_password(password),
        display_name="Pipeline Test",
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    token = auth_service.create_access_token(user.id)
    print(f"  Created test user: {email} (id: {user.id[:8]}...)")
    return user, token


async def seed_entries(db, user: User) -> list[Entry]:
    """Insert 20 sample entries and return them."""
    entries = []
    for i, data in enumerate(SAMPLE_ENTRIES):
        entry = Entry(
            id=str(uuid.uuid4()),
            user_id=user.id,
            status="completed",
            transcription=data["transcription"],
            ai_summary=data["summary"],
            mood=data["mood"],
            tags=data["tags"],
            language_code="en",
            language_name="english",
            entry_date=f"2026-{6:02d}-{(i % 30) + 1:02d}",
        )
        entry = await entry_repo.create_entry(db, entry)
        entries.append(entry)
        print(f"  [{i+1}/20] Created: {data['mood']:12s} | {data['tags'][0]:20s} | {data['transcription'][:50]}...")
    return entries


async def index_all_entries(entries: list[Entry]):
    """Index all entries to Pinecone."""
    print(f"\n  Indexing {len(entries)} entries to Pinecone...")
    for i, entry in enumerate(entries, 1):
        await index_entry(entry)
    print(f"  Done indexing.\n")


async def run_search_tests(user: User):
    """Run all search queries and display results."""
    print(f"\n{'='*80}")
    print(f"  SEARCH TESTS")
    print(f"{'='*80}\n")

    async with async_session_factory() as db:
        for q in SEARCH_QUERIES:
            print(f"{'─'*80}")
            print(f"  QUERY: \"{q}\"")
            print(f"{'─'*80}")

            start = time.monotonic()

            entries, scores = await search_entries(q, user.id, db, top_k=5)
            if not entries:
                print(f"  ⚠ No entries found (latency: {int((time.monotonic()-start)*1000)}ms)")
                print()
                continue

            search_latency = int((time.monotonic() - start) * 1000)

            # Print Pinecone ranking
            print(f"  PINEcone RANKING (top {len(entries)}):")
            for e in entries:
                s = scores.get(e.id, 0)
                bar = "█" * int(s * 30)
                print(f"    {s:.3f} {bar:30s} | Mood: {e.mood:12s} | Tags: {str(e.tags)[:30]:30s} | {e.ai_summary[:40]}")

            # Now test the full answer_question pipeline
            result = await answer_question(q, user.id, db, display_name=user.display_name)
            llm_latency = int((time.monotonic() - start) * 1000) - search_latency

            print(f"\n  LLM ANSWER (search: {search_latency}ms, LLM: {llm_latency}ms, total: {search_latency+llm_latency}ms):")
            print(f"    {result['answer'][:200]}")

            print(f"\n  FULL CONTEXT sent to LLM ({result['context'].count('Entry')} entries, {len(result['context'])} chars):")
            for line in result['context'].split('\n'):
                print(f"    {line[:100]}")

            print()
            await asyncio.sleep(0.5)  # Small delay to avoid rate limits


async def verify_analytics(user: User):
    """Verify that search logs were created."""
    async with async_session_factory() as db:
        from app.repositories.analytics_repo import get_analytics_summary, get_search_logs
        summary = await get_analytics_summary(db, user.id)
        logs = await get_search_logs(db, user.id, limit=3)

        print(f"{'='*80}")
        print(f"  ANALYTICS VERIFICATION")
        print(f"{'='*80}\n")
        print(f"  Summary: {json.dumps(summary, indent=2)}")
        print(f"\n  Latest search logs:")
        for log in logs:
            print(f"    \"{log.query}\" → {log.latency_ms}ms success={log.success}")


async def main():
    print(f"{'='*80}")
    print(f"  END-TO-END PIPELINE TEST")
    print(f"  Time: {datetime.now(timezone.utc).isoformat()}")
    print(f"{'='*80}\n")

    async with async_session_factory() as db:
        user, token = await create_test_user(db)
        entries = await seed_entries(db, user)

    await index_all_entries(entries)
    await run_search_tests(user)
    await verify_analytics(user)

    print(f"\n{'='*80}")
    print(f"  TEST COMPLETE")
    print(f"{'='*80}")
    print(f"\n  Created: {len(entries)} entries")
    print(f"  Queries: {len(SEARCH_QUERIES)}")
    print(f"  User ID: {user.id}")
    print(f"  To clean up: sqlite3 server/db/mydiary.db \"DELETE FROM entries WHERE user_id='{user.id}'; DELETE FROM users WHERE id='{user.id}'; DELETE FROM search_logs WHERE user_id='{user.id}'; DELETE FROM app_events WHERE user_id='{user.id}';\"")


if __name__ == "__main__":
    asyncio.run(main())
