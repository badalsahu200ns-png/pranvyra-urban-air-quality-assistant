import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from datetime import datetime
from app.services.greeting_service import generate_personalized_greeting, KOLKATA_TZ

tests = [
    (datetime(2026, 11, 18, 4, 59, tzinfo=KOLKATA_TZ), "night", "Good night"),
    (datetime(2026, 11, 18, 5, 0, tzinfo=KOLKATA_TZ), "morning", "Good morning"),
    (datetime(2026, 11, 18, 12, 0, tzinfo=KOLKATA_TZ), "morning", "Good morning"),
    (datetime(2026, 11, 18, 12, 1, tzinfo=KOLKATA_TZ), "afternoon", "Good afternoon"),
    (datetime(2026, 11, 18, 17, 0, tzinfo=KOLKATA_TZ), "afternoon", "Good afternoon"),
    (datetime(2026, 11, 18, 17, 1, tzinfo=KOLKATA_TZ), "evening", "Good evening"),
    (datetime(2026, 11, 18, 22, 0, tzinfo=KOLKATA_TZ), "evening", "Good evening"),
    (datetime(2026, 11, 18, 22, 1, tzinfo=KOLKATA_TZ), "night", "Good night"),
]

for dt, expected_slot, expected_base in tests:
    res = generate_personalized_greeting("Rahul", "en", dt=dt)
    assert res["slot"] == expected_slot, f"Failed at {dt}: {res['slot']} != {expected_slot}"
    assert expected_base in res["spoken_greeting"], f"Failed base at {dt}"
    print(f"PASS: {dt.strftime('%I:%M %p')} -> {res['slot']} -> {res['spoken_greeting']}")

print("\nALL 8 BOUNDARY TESTS PASSED PERFECTLY!")
