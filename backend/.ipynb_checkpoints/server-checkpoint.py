
from fastapi import FastAPI, APIRouter, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import numpy as np
from sklearn.ensemble import RandomForestClassifier
import joblib
from pathlib import Path
import logging

app = FastAPI()
api_router = APIRouter(prefix="/api")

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

def train_cognitive_load_model():
    """Train a Random Forest model for cognitive load classification"""
    np.random.seed(42)
    
    n_samples = 300
    X_train = []
    y_train = []
    
    # Focused pattern: high WPM, low variance, few errors
    for _ in range(n_samples // 3):
        wpm = np.random.uniform(40, 70)
        hold_time = np.random.uniform(0.08, 0.15)
        flight_time = np.random.uniform(0.1, 0.2)
        variance = np.random.uniform(0.01, 0.05)
        backspaces = np.random.randint(0, 3)
        error_indicator = 1 if backspaces > 0 else 0
        consistency = 1 / (1 + variance)
        
        X_train.append([wpm, hold_time, flight_time, variance, backspaces, error_indicator, consistency])
        y_train.append('focused')
    
    # Distracted pattern: medium WPM, medium variance, moderate errors
    for _ in range(n_samples // 3):
        wpm = np.random.uniform(25, 45)
        hold_time = np.random.uniform(0.15, 0.25)
        flight_time = np.random.uniform(0.2, 0.4)
        variance = np.random.uniform(0.05, 0.15)
        backspaces = np.random.randint(3, 8)
        error_indicator = 1
        consistency = 1 / (1 + variance)
        
        X_train.append([wpm, hold_time, flight_time, variance, backspaces, error_indicator, consistency])
        y_train.append('distracted')
    
    # Drifting pattern: low WPM, high variance, many errors
    for _ in range(n_samples // 3):
        wpm = np.random.uniform(10, 30)
        hold_time = np.random.uniform(0.25, 0.4)
        flight_time = np.random.uniform(0.4, 0.8)
        variance = np.random.uniform(0.15, 0.3)
        backspaces = np.random.randint(8, 15)
        error_indicator = 1
        consistency = 1 / (1 + variance)
        
        X_train.append([wpm, hold_time, flight_time, variance, backspaces, error_indicator, consistency])
        y_train.append('drifting')
    
    X_train = np.array(X_train)
    y_train = np.array(y_train)
    
    model = RandomForestClassifier(n_estimators=100, random_state=42, max_depth=10)
    model.fit(X_train, y_train)
    
    model_path = Path(__file__).parent / 'cognitive_load_model.pkl'
    joblib.dump(model, model_path)
    
    return model

# Train or load model
try:
    model_path = Path(__file__).parent / 'cognitive_load_model.pkl'
    if model_path.exists():
        ml_model = joblib.load(model_path)
        print("✓ Model loaded successfully")
    else:
        ml_model = train_cognitive_load_model()
        print("✓ Model trained successfully")
except Exception as e:
    logging.warning(f"Failed to load model, training new one: {e}")
    ml_model = train_cognitive_load_model()

@api_router.get("/")
async def root():
    return {"message": "Cognitive Load Estimation API"}

@api_router.post("/predict", response_model=PredictionResponse)
async def predict_cognitive_load(request: PredictionRequest):
    try:
        features = np.array([[
            request.words_per_minute,
            request.average_key_hold_time_ms / 1000,
            request.time_between_keys_sec,
            request.variance_in_pauses,
            request.number_of_backspaces,
            request.error_indicator,
            request.typing_consistency
        ]])
        
        prediction = ml_model.predict(features)[0]
        probabilities = ml_model.predict_proba(features)[0]
        confidence = float(max(probabilities))
        
        return PredictionResponse(
            prediction=prediction,
            confidence=round(confidence, 2)
        )
    except Exception as e:
        logging.error(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["http://localhost:3000"],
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
