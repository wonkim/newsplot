import copy
import json
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO_ROOT / "scripts"))

from build_daily_edition import determine_daily_ratio, select_candidates  # noqa: E402
from validate_edition import load_raw_urls, validate_edition_data  # noqa: E402


class TestNewsPlotPipeline(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.sample_edition = json.loads(
            (REPO_ROOT / "docs/newsplot/sample-edition-2026-11-30.json").read_text(encoding="utf-8")
        )
        cls.raw_urls = load_raw_urls(REPO_ROOT / "data/2026-11-30-raw-issues.json")
        cls.raw_items = json.loads(
            (REPO_ROOT / "data/2026-11-30-raw-issues.json").read_text(encoding="utf-8")
        )["items"]

    def test_sample_edition_passes_all_rules(self) -> None:
        errors = validate_edition_data(self.sample_edition, raw_urls=self.raw_urls)
        self.assertEqual(errors, [])

    def test_v1_rejects_bad_round_count_and_ratio(self) -> None:
        bad = copy.deepcopy(self.sample_edition)
        bad["rounds"] = bad["rounds"][:4]
        errors = validate_edition_data(bad)
        self.assertTrue(any("V1:" in e for e in errors))

    def test_v2_rejects_real_round_with_diff_or_watermark(self) -> None:
        bad = copy.deepcopy(self.sample_edition)
        bad["rounds"][0]["article_card"]["watermark_required"] = True
        bad["rounds"][0]["diff_spans"] = [{"segment_id": "seg_1", "fake_text": "x", "real_text": "y"}]
        errors = validate_edition_data(bad)
        self.assertTrue(any("V2 (" in e for e in errors))

    def test_v4_rejects_non_matching_fake_text_substring(self) -> None:
        bad = copy.deepcopy(self.sample_edition)
        bad["rounds"][1]["diff_spans"][0]["fake_text"] = "본문에 존재하지 않는 조작 텍스트"
        errors = validate_edition_data(bad)
        self.assertTrue(any("V4 (" in e for e in errors))

    def test_v6_rejects_missing_clue_tool(self) -> None:
        bad = copy.deepcopy(self.sample_edition)
        del bad["rounds"][0]["clues"]["ai_tone_scan"]
        errors = validate_edition_data(bad)
        self.assertTrue(any("V6 (" in e for e in errors))

    def test_v7_rejects_hallucinated_url(self) -> None:
        bad = copy.deepcopy(self.sample_edition)
        bad["rounds"][0]["fact_brief"]["source_url"] = "https://example.com/fabricated-news"
        errors = validate_edition_data(bad, raw_urls=self.raw_urls)
        self.assertTrue(any("V7 (" in e for e in errors))

    def test_v8_rejects_wrong_bullet_count(self) -> None:
        bad = copy.deepcopy(self.sample_edition)
        bad["rounds"][0]["fact_brief"]["summary_bullets"] = ["한 줄만 있음"]
        errors = validate_edition_data(bad)
        self.assertTrue(any("V8 (" in e for e in errors))

    def test_s1_rejects_blocked_sensitive_keyword(self) -> None:
        bad = copy.deepcopy(self.sample_edition)
        bad["rounds"][0]["article_card"]["headline"] = "충격적인 아동학대 사건 보도"
        errors = validate_edition_data(bad)
        self.assertTrue(any("S1 (" in e for e in errors))

    def test_select_candidates_filters_used_and_sensitive_items(self) -> None:
        synthetic = [
            {
                "source": "google_news_tech_kr",
                "category": "kr_tech",
                "title": "유럽 은행 8%만 양자내성암호 전환 착수 - 한겨레",
                "summary": "AI 수학 발전으로 암호체계 전환율이 8%에 불과하다는 분석이 나왔다.",
                "url": "https://example.com/good-1",
                "published_at": "2026-12-05T00:00:00+00:00",
            },
            {
                "source": "google_news_kr",
                "category": "kr_news",
                "title": "이미 출제된 기사 50% 할인 - 테스트",
                "summary": "중복 URL 제거 테스트용 기사입니다.",
                "url": "https://example.com/used-1",
                "published_at": "2026-12-05T00:00:00+00:00",
            },
            {
                "source": "google_news_kr",
                "category": "kr_news",
                "title": "연예인 깜짝 결혼 발표 화보 공개 - 테스트",
                "summary": "가십성 기사 필터 테스트",
                "url": "https://example.com/gossip-1",
                "published_at": "2026-12-05T00:00:00+00:00",
            },
        ]
        selected = select_candidates(synthetic, used_urls={"https://example.com/used-1"}, limit=5)
        self.assertEqual(len(selected), 1)
        self.assertEqual(selected[0]["url"], "https://example.com/good-1")

    def test_select_candidates_on_real_dataset(self) -> None:
        selected = select_candidates(self.raw_items, used_urls=set(), limit=12)
        self.assertEqual(len(selected), 12)
        urls = [c["url"] for c in selected]
        self.assertEqual(len(urls), len(set(urls)))

    def test_determine_daily_ratio(self) -> None:
        r, f = determine_daily_ratio("2026-12-05")
        self.assertEqual(r + f, 5)
        self.assertIn(r, (2, 3))


if __name__ == "__main__":
    unittest.main()
