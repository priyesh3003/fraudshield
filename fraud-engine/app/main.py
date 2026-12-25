from fastapi import FastAPI
from pydantic import BaseModel, Field
from .scoring import calculate_risk

app = FastAPI(title="FraudShield Risk Engine", version="1.0.0")

class TransactionFeatures(BaseModel):
    amount: float = Field(gt=0)
    previousTransactionsIn10Min: int = Field(ge=0)
    isNewDevice: bool
    locationChanged: bool

@app.get("/health")
def health():
    return {"status": "ok", "service": "FraudShield Risk Engine"}

@app.post("/analyse")
def analyse(features: TransactionFeatures):
    return calculate_risk(features.model_dump())
