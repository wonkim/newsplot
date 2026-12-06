#!/usr/bin/env python3
"""
Send W3C Web Push notifications to NewsPlot subscribers stored in Cloud Firestore
(`push_subscriptions/{uid}`) right after a new daily edition is published.

Auth & secrets (read from environment variables):
  - FIREBASE_SERVICE_ACCOUNT_JSON: GCP/Firebase service account JSON string
  - VAPID_PRIVATE_KEY: Base64url ECDSA P-256 private key matching push-config.js
  - VAPID_SUBJECT (optional): mailto: or https: contact URI

Gracefully skips with exit code 0 if secrets are not configured yet so daily
publishing never breaks while push secrets are being set up.
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

DEFAULT_SITE_URL = "https://wonkim.github.io/newsplot/"
DEFAULT_VAPID_SUBJECT = "mailto:newsplot-alerts@users.noreply.github.com"
FIRESTORE_SCOPE = "https://www.googleapis.com/auth/datastore"


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def build_notification_payload(edition_id: str, edition_data: dict[str, Any] | None = None, site_url: str = DEFAULT_SITE_URL) -> dict[str, Any]:
    """Build a spoiler-free daily notification payload."""
    round_count = len((edition_data or {}).get("rounds", [])) or 5
    return {
        "title": f"📰 NewsPlot #{edition_id} 새 뉴스 도착!",
        "body": f"오늘의 진짜 뉴스 vs AI 변조 {round_count}라운드가 발행되었습니다. 지금 팩트체크에 도전하세요!",
        "url": site_url,
        "tag": f"newsplot-edition-{edition_id}",
        "editionId": edition_id,
    }


def parse_firestore_subscription_doc(doc: dict[str, Any]) -> dict[str, Any] | None:
    """Convert a Firestore REST API document into a pywebpush subscription dict."""
    name = str(doc.get("name") or "")
    fields = doc.get("fields") or {}
    endpoint = str((fields.get("endpoint") or {}).get("stringValue") or "")
    p256dh = str((fields.get("p256dh") or {}).get("stringValue") or "")
    auth = str((fields.get("auth") or {}).get("stringValue") or "")
    if not name or not endpoint.startswith("https://") or not p256dh or not auth:
        return None
    return {
        "doc_name": name,
        "subscription_info": {
            "endpoint": endpoint,
            "keys": {
                "p256dh": p256dh,
                "auth": auth,
            },
        },
    }


def fetch_google_access_token(service_account: dict[str, Any]) -> str:
    """Mint an OAuth2 access token from a service account JSON using cryptography RS256."""
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import padding

    now = int(time.time())
    token_uri = service_account.get("token_uri") or "https://oauth2.googleapis.com/token"
    header = _b64url(json.dumps({"alg": "RS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    claims = _b64url(
        json.dumps(
            {
                "iss": service_account["client_email"],
                "scope": FIRESTORE_SCOPE,
                "aud": token_uri,
                "iat": now,
                "exp": now + 3600,
            },
            separators=(",", ":"),
        ).encode("utf-8")
    )
    signing_input = f"{header}.{claims}".encode("ascii")
    private_key = serialization.load_pem_private_key(
        service_account["private_key"].encode("utf-8"),
        password=None,
    )
    signature = private_key.sign(signing_input, padding.PKCS1v15(), hashes.SHA256())
    assertion = f"{header}.{claims}.{_b64url(signature)}"

    body = urllib.parse.urlencode(
        {
            "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
            "assertion": assertion,
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        token_uri,
        data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        token_data = json.loads(resp.read().decode("utf-8"))
    return str(token_data["access_token"])


def list_firestore_subscriptions(project_id: str, access_token: str) -> list[dict[str, Any]]:
    """List all documents in the `push_subscriptions` collection."""
    base_url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/push_subscriptions"
    results: list[dict[str, Any]] = []
    page_token: str | None = None

    while True:
        params = {"pageSize": "100"}
        if page_token:
            params["pageToken"] = page_token
        url = f"{base_url}?{urllib.parse.urlencode(params)}"
        req = urllib.request.Request(
            url,
            headers={"Authorization": f"Bearer {access_token}"},
            method="GET",
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            if err.code == 404:
                return []
            raise

        for doc in data.get("documents", []):
            parsed = parse_firestore_subscription_doc(doc)
            if parsed:
                results.append(parsed)

        page_token = data.get("nextPageToken")
        if not page_token:
            break

    return results


def delete_firestore_doc(doc_name: str, access_token: str) -> None:
    url = f"https://firestore.googleapis.com/v1/{doc_name}"
    req = urllib.request.Request(
        url,
        headers={"Authorization": f"Bearer {access_token}"},
        method="DELETE",
    )
    try:
        with urllib.request.urlopen(req, timeout=15):
            pass
    except urllib.error.HTTPError as err:
        if err.code != 404:
            print(f"[warn] Failed to delete expired subscription ({err.code})", file=sys.stderr)


def write_summary(path_str: str | None, edition_id: str, total: int, sent: int, expired: int, failed: int, note: str = "") -> None:
    if not path_str:
        return
    lines = [
        f"### 🔔 Web Push Delivery (`#{edition_id}`)",
        "",
    ]
    if note:
        lines.append(note)
    else:
        lines.append(f"- Subscribers: **{total}** · Sent: **{sent}** · Expired pruned: **{expired}** · Failed: **{failed}**")
    lines.append("")
    with open(path_str, "a", encoding="utf-8") as fh:
        fh.write("\n".join(lines))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Send daily NewsPlot Web Push notifications")
    parser.add_argument("--edition-date", required=True, help="Edition ID (YYYY-MM-DD)")
    parser.add_argument("--edition-file", default="", help="Optional path to edition JSON")
    parser.add_argument("--site-url", default=DEFAULT_SITE_URL, help="Landing URL when notification is clicked")
    parser.add_argument("--summary-output", default="", help="Optional Markdown summary file (e.g. $GITHUB_STEP_SUMMARY)")
    parser.add_argument("--dry-run", action="store_true", help="Print payload without sending pushes")
    args = parser.parse_args(argv)

    edition_data = None
    if args.edition_file and Path(args.edition_file).exists():
        edition_data = json.loads(Path(args.edition_file).read_text(encoding="utf-8"))

    payload = build_notification_payload(args.edition_date, edition_data, site_url=args.site_url)

    if args.dry_run:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 0

    sa_raw = os.environ.get("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()
    vapid_private_key = os.environ.get("VAPID_PRIVATE_KEY", "").strip()
    vapid_subject = os.environ.get("VAPID_SUBJECT", DEFAULT_VAPID_SUBJECT).strip() or DEFAULT_VAPID_SUBJECT

    if not sa_raw or not vapid_private_key:
        msg = "⏭️ Skipped Web Push: `FIREBASE_SERVICE_ACCOUNT_JSON` or `VAPID_PRIVATE_KEY` secret is not configured yet."
        print(msg)
        write_summary(args.summary_output, args.edition_date, 0, 0, 0, 0, note=msg)
        return 0

    service_account = json.loads(sa_raw)
    project_id = service_account.get("project_id")
    if not project_id:
        print("[error] FIREBASE_SERVICE_ACCOUNT_JSON is missing project_id", file=sys.stderr)
        return 1

    access_token = fetch_google_access_token(service_account)
    subscribers = list_firestore_subscriptions(project_id, access_token)
    if not subscribers:
        msg = "ℹ️ No active Web Push subscribers yet."
        print(msg)
        write_summary(args.summary_output, args.edition_date, 0, 0, 0, 0, note=msg)
        return 0

    from pywebpush import WebPushException, webpush

    payload_json = json.dumps(payload, ensure_ascii=False)
    sent = 0
    expired = 0
    failed = 0

    for item in subscribers:
        try:
            webpush(
                subscription_info=item["subscription_info"],
                data=payload_json,
                vapid_private_key=vapid_private_key,
                vapid_claims={"sub": vapid_subject},
                ttl=43200,  # 12 hours
            )
            sent += 1
        except WebPushException as exc:
            status_code = getattr(getattr(exc, "response", None), "status_code", None)
            if status_code in (404, 410):
                delete_firestore_doc(item["doc_name"], access_token)
                expired += 1
            else:
                failed += 1
                print(f"[warn] WebPush failed (HTTP {status_code}): {exc}", file=sys.stderr)
        except Exception as exc:
            failed += 1
            print(f"[warn] Unexpected WebPush error: {exc}", file=sys.stderr)

    print(f"Web Push complete for #{args.edition_date}: total={len(subscribers)} sent={sent} expired_pruned={expired} failed={failed}")
    write_summary(args.summary_output, args.edition_date, len(subscribers), sent, expired, failed)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
