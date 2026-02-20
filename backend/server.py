from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import numpy as np
import joblib
from pathlib import Path
import logging

app = FastAPI()
api_router = APIRouter(prefix="/api")

# -----------------------------
# Request and Response Models
# -----------------------------
class PredictionRequest(BaseModel):
    words_per_minute: float
    average_key_hold_time_ms: float
    time_between_keys_sec: float
    variance_in_pauses: float
    number_of_backspaces: int
    error_indicator: int
    typing_consistency: float


class PredictionResponse(BaseModel):
    prediction: str
    confidence: float


# -----------------------------
# Load trained model
# -----------------------------
BASE_DIR = Path(__file__).parent

try:
    model = joblib.load(BASE_DIR / "model.pkl")
    scaler = joblib.load(BASE_DIR / "scaler.pkl")
    print("✓ Trained model loaded successfully")
except Exception as e:
    raise RuntimeError(f"Model loading failed: {e}")


# -----------------------------
# Routes
# -----------------------------
@api_router.get("/")
async def root():
    return {"message": "Cognitive Load Estimation API"}


@api_router.post("/predict", response_model=PredictionResponse)
async def predict_cognitive_load(request: PredictionRequest):
    try:
        # Feature order must match training
        features = np.array([[
            request.words_per_minute,
            request.average_key_hold_time_ms,
            request.time_between_keys_sec,
            request.variance_in_pauses,
            request.number_of_backspaces,
            request.error_indicator,
            request.typing_consistency
        ]])

        # Scale features
        features_scaled = scaler.transform(features)

        # Get probabilities
        probabilities = model.predict_proba(features_scaled)[0]
        classes = list(model.classes_)

        # Get focused probability
        if "Focused" in classes:
            focused_index = classes.index("Focused")
            focused_confidence = probabilities[focused_index]
        else:
            focused_confidence = max(probabilities)

        # Manual threshold logic
        if focused_confidence > 0.6:
            prediction = "Focused"
        elif focused_confidence > 0.4:
            prediction = "Neutral"
        else:
            prediction = "High Cognitive Load"

        return PredictionResponse(
            prediction=prediction,
            confidence=round(float(focused_confidence), 2)
        )

    except Exception as e:
        logging.error(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Include router
app.include_router(api_router)

# CORS settings
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # allow all for testing
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
