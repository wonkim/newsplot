import unittest
from scripts.send_web_push import (
    build_notification_payload,
    parse_firestore_subscription_doc,
)


class TestWebPushSender(unittest.TestCase):
    def test_build_notification_payload_is_spoiler_free(self):
        edition = {
            "edition_id": "2026-12-06",
            "rounds": [
                {"verdict": "FAKE", "article_card": {"headline": "비밀 스포일러 제목"}}
                for _ in range(5)
            ],
        }
        payload = build_notification_payload("2026-12-06", edition)
        self.assertIn("#2026-12-06", payload["title"])
        self.assertIn("5라운드", payload["body"])
        self.assertNotIn("비밀 스포일러", payload["body"])
        self.assertEqual(payload["tag"], "newsplot-edition-2026-12-06")
        self.assertEqual(payload["url"], "https://wonkim.github.io/newsplot/")

    def test_parse_firestore_subscription_doc_valid_and_invalid(self):
        valid_doc = {
            "name": "projects/newsplot-web/databases/(default)/documents/push_subscriptions/uid123",
            "fields": {
                "endpoint": {"stringValue": "https://fcm.googleapis.com/fcm/send/abc12345678901234567"},
                "p256dh": {"stringValue": "BOr7abc123456789012345678901234567890"},
                "auth": {"stringValue": "authSecret123456"},
            },
        }
        parsed = parse_firestore_subscription_doc(valid_doc)
        self.assertIsNotNone(parsed)
        self.assertEqual(parsed["doc_name"], valid_doc["name"])
        self.assertEqual(
            parsed["subscription_info"]["endpoint"],
            "https://fcm.googleapis.com/fcm/send/abc12345678901234567",
        )

        # Reject non-HTTPS endpoint
        bad_doc = {
            "name": "projects/newsplot-web/databases/(default)/documents/push_subscriptions/uid999",
            "fields": {
                "endpoint": {"stringValue": "http://insecure.example.com/push"},
                "p256dh": {"stringValue": "BOr7abc123456789012345678901234567890"},
                "auth": {"stringValue": "authSecret123456"},
            },
        }
        self.assertIsNone(parse_firestore_subscription_doc(bad_doc))


if __name__ == "__main__":
    unittest.main()
