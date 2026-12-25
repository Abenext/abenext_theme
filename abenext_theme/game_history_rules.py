"""Pure, bounded filters for the authenticated arcade history endpoint."""
PAGE_SIZE = 25
OUTCOMES = ("all", "won", "lost", "draw", "abandoned")


def filters_for(user, games, game, outcome, page):
    if not isinstance(game, str) or (game != "all" and game not in games):
        raise ValueError("Unknown game")
    if not isinstance(outcome, str) or outcome not in OUTCOMES:
        raise ValueError("Unknown result")
    if isinstance(page, bool) or not isinstance(page, (str, int)):
        raise ValueError("Invalid page")
    if isinstance(page, str) and (not page.isascii() or not page.isdecimal() or len(page) > 4):
        raise ValueError("Invalid page")
    page = int(page)
    if not 1 <= page <= 1000:
        raise ValueError("Invalid page")
    filters = {"player": user}
    if game != "all":
        filters["game"] = game
    if outcome != "all":
        filters["outcome"] = outcome
    return filters, page, (page - 1) * PAGE_SIZE


def public_row(row, match=None):
    return {
        "id": row["name"],
        "game": row["game"],
        "score": int(row.get("score") or 0),
        "seconds": int(row.get("seconds") or 0),
        "level": int(row.get("level") or 1),
        "outcome": row["outcome"],
        "recorded_at": str(row["creation"])[:19],
        "mode": "online" if match is not None else "solo",
        "opponent": match,
    }
