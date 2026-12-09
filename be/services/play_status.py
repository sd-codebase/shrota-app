"""
Read-only health check of the Google Play connection, for the admin Billing
page. Answers: is the service account set up, can it reach this app, may it
verify orders, are our plans and Prime books present in Play, and are
real-time notifications set up. Nothing is created or changed in Play.
"""
from datetime import datetime
from typing import Optional

from config import (
    GOOGLE_PLAY_LISTING_LANGUAGE,
    GOOGLE_PLAY_PACKAGE_NAME,
    GOOGLE_PLAY_PRICE_REGIONS,
    GOOGLE_PLAY_RTDN_AUDIENCE,
    GOOGLE_PLAY_RTDN_SERVICE_ACCOUNT,
    GOOGLE_PLAY_SYNC_ENABLED,
)
from services import google_play
from services.google_play import GooglePlayError, GooglePlayNotConfigured


def _check(key: str, label: str, status: str, detail: str, hint: Optional[str] = None) -> dict:
    return {"key": key, "label": label, "status": status, "detail": detail, "hint": hint}


def _api_failure(exc: GooglePlayError, not_found: str, no_access: str) -> tuple[str, str]:
    """(detail, hint) for a failed Play call."""
    if exc.status == 404:
        return exc.message, not_found
    if exc.status in (401, 403):
        return exc.message, no_access
    if exc.status in (502, 503):
        return exc.message, "Google Play could not be reached. Check the server's internet connection and try again."
    return exc.message, None


NO_ACCESS = (
    "In Play Console, Users and permissions, invite this service account with: View financial data, "
    "Manage orders and subscriptions, Manage store presence. New permissions can take a few hours to apply."
)
NOT_FOUND = (
    f"Play does not know an app with package '{GOOGLE_PLAY_PACKAGE_NAME}' for this account. Check that the app is "
    "in this developer account, that GOOGLE_PLAY_PACKAGE_NAME is right, and that the Google Play Android "
    "Developer API is enabled in the linked Google Cloud project."
)


def compare_catalogue(
    plans: list[dict], books: list[dict], play_subscriptions: list[str], play_products: list[str]
) -> dict:
    """
    What we expect to sell versus what Play has. plans/books are dicts with
    'name', 'play_product_id' and 'sell' (whether it should be on sale).
    """
    play_subs, play_prods = set(play_subscriptions), set(play_products)
    missing = [
        {"kind": "plan", "name": p["name"], "product_id": p["play_product_id"]}
        for p in plans if p["sell"] and p["play_product_id"] not in play_subs
    ] + [
        {"kind": "book", "name": b["name"], "product_id": b["play_product_id"]}
        for b in books if b["sell"] and b["play_product_id"] not in play_prods
    ]
    ours = {p["play_product_id"] for p in plans} | {b["play_product_id"] for b in books}
    unknown = sorted((play_subs | play_prods) - ours)
    return {"missing_in_play": missing, "in_play_not_in_admin": unknown}


async def run_checks(
    plans: list[dict], books: list[dict], sync_counts: dict, last_rtdn_at: Optional[datetime]
) -> dict:
    checks: list[dict] = []
    account: dict = {}
    catalogue: Optional[dict] = None

    # 1. Service account file
    try:
        account = google_play.service_account_info()
        checks.append(_check("service_account", "Service account file", "ok", account["email"]))
        have_file = True
    except GooglePlayNotConfigured as exc:
        checks.append(_check(
            "service_account", "Service account file", "fail", exc.message,
            "Create a service account key in the Google Cloud project linked to the new Play account and save it "
            "as be/secrets/google-play-service-account.json.",
        ))
        have_file = False

    def skipped(key: str, label: str, reason: str):
        checks.append(_check(key, label, "skipped", reason))

    # 2. Token
    have_token = False
    if have_file:
        try:
            await google_play.verify_access_token()
            checks.append(_check("token", "Google sign-in", "ok", "Google issued an access token"))
            have_token = True
        except GooglePlayError as exc:
            checks.append(_check(
                "token", "Google sign-in", "fail", exc.message,
                "The key may be revoked or wrong, or the server clock may be off. Create a new key and replace the file.",
            ))
    else:
        skipped("token", "Google sign-in", "Needs the service account file")

    # 3. App access (also gives subscriptions list)
    play_subs: Optional[list[str]] = None
    if have_token:
        try:
            play_subs = await google_play.list_subscription_ids()
            checks.append(_check(
                "app_access", "Access to the app in Play", "ok",
                f"Can read '{GOOGLE_PLAY_PACKAGE_NAME}' ({len(play_subs)} subscription(s) in Play)",
            ))
        except GooglePlayError as exc:
            detail, hint = _api_failure(exc, NOT_FOUND, NO_ACCESS)
            checks.append(_check("app_access", "Access to the app in Play", "fail", detail, hint))
    else:
        skipped("app_access", "Access to the app in Play", "Needs Google sign-in")

    # 4. Orders permission
    if have_token and play_subs is not None:
        try:
            await google_play.probe_orders_permission()
            checks.append(_check(
                "orders", "Permission to verify purchases", "ok",
                "Can look up orders (needed to verify and acknowledge purchases)",
            ))
        except GooglePlayError as exc:
            detail, hint = _api_failure(exc, NOT_FOUND, NO_ACCESS)
            checks.append(_check("orders", "Permission to verify purchases", "fail", detail, hint))
    else:
        skipped("orders", "Permission to verify purchases", "Needs access to the app")

    # 5. Catalogue
    if have_token and play_subs is not None:
        try:
            play_products = await google_play.list_book_product_ids()
            catalogue = compare_catalogue(plans, books, play_subs, play_products)
            catalogue["play_subscriptions"] = len(play_subs)
            catalogue["play_book_products"] = len(play_products)
            missing = len(catalogue["missing_in_play"])
            if missing:
                checks.append(_check(
                    "catalogue", "Plans and Prime books in Play", "warn",
                    f"{missing} item(s) on sale in the admin are not in Play yet",
                    "Run the sync from Billing (Plans and Prime books) once the connection checks are green.",
                ))
            else:
                checks.append(_check(
                    "catalogue", "Plans and Prime books in Play", "ok",
                    f"Play has {len(play_subs)} subscription(s) and {len(play_products)} book product(s); nothing missing",
                ))
        except GooglePlayError as exc:
            detail, hint = _api_failure(exc, NOT_FOUND, NO_ACCESS)
            checks.append(_check("catalogue", "Plans and Prime books in Play", "fail", detail, hint))
    else:
        skipped("catalogue", "Plans and Prime books in Play", "Needs access to the app")

    # 6. Sync switch
    if GOOGLE_PLAY_SYNC_ENABLED:
        checks.append(_check("sync_flag", "Syncing to Play", "ok", "On: saving a Prime book or plan updates Play"))
    else:
        checks.append(_check(
            "sync_flag", "Syncing to Play", "warn", "Off (GOOGLE_PLAY_SYNC_ENABLED=false)",
            "Products and plans will not be created in Play until this is set to true and the backend restarted.",
        ))

    # 7. Real-time notifications
    if GOOGLE_PLAY_RTDN_AUDIENCE and GOOGLE_PLAY_RTDN_SERVICE_ACCOUNT:
        when = f"last received {last_rtdn_at.isoformat()}" if last_rtdn_at else "none received yet"
        checks.append(_check("rtdn", "Real-time notifications", "ok" if last_rtdn_at else "warn", f"Configured; {when}",
                             None if last_rtdn_at else "Make a test purchase or send a test notification from Play Console (Monetization setup)."))
    else:
        checks.append(_check(
            "rtdn", "Real-time notifications", "warn", "Not configured",
            "Create a Pub/Sub topic and push subscription for the new Play account, then set "
            "GOOGLE_PLAY_RTDN_AUDIENCE and GOOGLE_PLAY_RTDN_SERVICE_ACCOUNT. Renewals, cancellations and refunds depend on it.",
        ))

    failing = [c for c in checks if c["status"] == "fail"]
    warnings = [c for c in checks if c["status"] == "warn"]
    return {
        "ready": not failing,
        "summary": ("Not ready: fix the failing checks" if failing
                    else "Connected, with items to review" if warnings else "Connected and ready"),
        "package_name": GOOGLE_PLAY_PACKAGE_NAME,
        "service_account_email": account.get("email"),
        "google_cloud_project": account.get("project_id"),
        "sync_enabled": GOOGLE_PLAY_SYNC_ENABLED,
        "price_regions": GOOGLE_PLAY_PRICE_REGIONS,
        "listing_language": GOOGLE_PLAY_LISTING_LANGUAGE,
        "rtdn_audience": GOOGLE_PLAY_RTDN_AUDIENCE or None,
        "rtdn_service_account": GOOGLE_PLAY_RTDN_SERVICE_ACCOUNT or None,
        "last_rtdn_at": last_rtdn_at,
        "sync_counts": sync_counts,
        "catalogue": catalogue,
        "checks": checks,
    }
