def calculate_risk(features: dict) -> dict:
    """Transparent starter rules. Points are illustrative, not industry standards."""
    score = 0
    reasons = []

    if features["amount"] >= 20000:
        score += 30
        reasons.append("Transaction amount is unusually high")

    if features["previousTransactionsIn10Min"] >= 3:
        score += 30
        reasons.append("Several transactions were made within 10 minutes")

    if features["isNewDevice"]:
        score += 20
        reasons.append("This device has not been seen for this account")

    if features["locationChanged"]:
        score += 20
        reasons.append("Transaction location differs from recent activity")

    score = min(score, 100)
    if score >= 70:
        level = "HIGH"
    elif score >= 30:
        level = "MEDIUM"
    else:
        level = "LOW"

    if not reasons:
        reasons.append("No configured risk rules were triggered")

    return {
        "riskScore": score,
        "riskLevel": level,
        "reasons": reasons
    }
