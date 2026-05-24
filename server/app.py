# ============================================================
# app.py
# HEALTH CONDITION PREDICTION - SERVER/API SCRIPT
# Fixed categorical encoding fallback + SHAP/LIME-style explanation
# ============================================================

import os
import json
import pickle
from typing import Dict, Any, List

from flask_cors import CORS
import numpy as np
import pandas as pd
from flask import Flask, jsonify, request


# ============================================================
# Paths
# ============================================================

OUTPUT_DIR = "outputs"

MODEL_PATH = os.path.join(OUTPUT_DIR, "final_stacking_lr_model.pkl")
SCALER_PATH = os.path.join(OUTPUT_DIR, "final_scaler.pkl")
METADATA_PATH = os.path.join(OUTPUT_DIR, "final_model_metadata.json")

GLOBAL_SHAP_CSV_PATH = os.path.join(OUTPUT_DIR, "final_shap_feature_importance.csv")
GLOBAL_FEATURE_IMPORTANCE_CSV_PATH = os.path.join(
    OUTPUT_DIR,
    "final_feature_importance.csv",
)


# ============================================================
# Flask app
# ============================================================

app = Flask(__name__)
CORS(app)


# ============================================================
# Labels + fallback encoding maps
# ============================================================

DEFAULT_TARGET_NAMES = [
    "Very Poor",
    "Poor",
    "Average",
    "Good",
    "Very Good",
]

DEFAULT_TARGET_INVERSE_MAP = {
    "0": "Very Poor",
    "1": "Poor",
    "2": "Average",
    "3": "Good",
    "4": "Very Good",
    0: "Very Poor",
    1: "Poor",
    2: "Average",
    3: "Good",
    4: "Very Good",
}

DEFAULT_ENCODING_MAPS = {
    "What is your age group?": {
        "18-20": 1,
        "18–20": 1,
        "21-23": 2,
        "21–23": 2,
        "24-26": 3,
        "24–26": 3,
        "Above 26": 4,
    },
    "What is your gender?": {
        "Male": 1,
        "Female": 0,
        "Other": 2,
        "male": 1,
        "female": 0,
        "other": 2,
    },
    "What is your current level of study?": {
        "1st Year": 1,
        "2nd Year": 2,
        "3rd Year": 3,
        "4th Year": 4,
        "Postgraduate": 5,
    },
    "How many main meals (breakfast, lunch, dinner) do you usually eat per day?": {
        "1 meal": 1,
        "2 meals": 2,
        "3 meals": 3,
        "More than 3 meals": 4,
    },
    "How often do you skip breakfast?": {
        "Never": 0,
        "Rarely (1-2 times a week)": 1,
        "Rarely (1–2 times a week)": 1,
        "Sometimes (3-4 times a week)": 2,
        "Sometimes (3–4 times a week)": 2,
        "Often (5-6 times a week)": 3,
        "Often (5–6 times a week)": 3,
        "Always (every day)": 4,
        "Always": 4,
    },
    "How often do you eat fast food (e.g., burgers, pizza, fried chicken)?": {
        "Rarely/Never": 0,
        "1-2 times a week": 1,
        "1–2 times a week": 1,
        "3-4 times a week": 2,
        "3–4 times a week": 2,
        "Daily": 3,
    },
    "How often do you consume sugary drinks (e.g., soft drinks, energy drinks)?": {
        "Rarely/Never": 0,
        "1-2 times a week": 1,
        "1–2 times a week": 1,
        "3-4 times a week": 2,
        "3–4 times a week": 2,
        "Daily": 3,
    },
    "Do you usually follow a balanced diet (fruits, vegetables, proteins, grains)?": {
        "Never": 0,
        "Rarely": 1,
        "Sometimes": 2,
        "Yes, regularly": 3,
    },
    "Do you skip meals due to academic pressure or time shortage?": {
        "Never": 0,
        "Rarely": 1,
        "Sometimes": 2,
        "Yes, frequently": 3,
    },
    "Do you usually eat late at night (after 10 PM)?": {
        "Never": 0,
        "Rarely": 1,
        "Sometimes": 2,
        "Often": 3,
        "Always": 4,
    },
    "How many glasses of water do you drink per day on average?": {
        "Less than 3 glasses": 1,
        "Less than 3": 1,
        "3-5 glasses": 2,
        "3–5 glasses": 2,
        "3-5": 2,
        "3–5": 2,
        "6-8 glasses": 3,
        "6–8 glasses": 3,
        "6-8": 3,
        "6–8": 3,
        "More than 8 glasses": 4,
        "More than 8": 4,
    },
    "How often do you engage in physical activity or exercise (at least 30 minutes)?": {
        "Never": 0,
        "Rarely": 1,
        "Once a week": 2,
        "A few times a week": 3,
        "Daily": 4,
    },
    "On average, how many hours of sleep do you get per night?": {
        "Less than 5 hours": 1,
        "5-6 hours": 2,
        "5–6 hours": 2,
        "7-8 hours": 3,
        "7–8 hours": 3,
        "More than 8 hours": 4,
    },
    "How often do you feel stressed or anxious due to academic or personal reasons?": {
        "Never": 0,
        "Rarely": 1,
        "Sometimes": 2,
        "Often": 3,
        "Always": 4,
    },
}


# ============================================================
# Error message
# ============================================================

def missing_training_files_message(path: str) -> str:
    return (
        f"\nRequired file missing: {path}\n\n"
        "Fix:\n"
        "1. Make sure the trained files are inside the outputs folder.\n"
        "2. Make sure app.py is using the correct file names.\n"
        "3. Restart the server:\n\n"
        "   python app.py\n"
    )


# ============================================================
# Load files
# ============================================================

def load_pickle(path: str):
    if not os.path.exists(path):
        raise FileNotFoundError(missing_training_files_message(path))

    with open(path, "rb") as f:
        return pickle.load(f)


def load_json(path: str):
    if not os.path.exists(path):
        raise FileNotFoundError(missing_training_files_message(path))

    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


try:
    print("=" * 80)
    print("CHECKING MODEL FILE PATHS")
    print("=" * 80)
    print("CURRENT FOLDER:", os.getcwd())
    print("MODEL_PATH:", os.path.abspath(MODEL_PATH), os.path.exists(MODEL_PATH))
    print("SCALER_PATH:", os.path.abspath(SCALER_PATH), os.path.exists(SCALER_PATH))
    print("METADATA_PATH:", os.path.abspath(METADATA_PATH), os.path.exists(METADATA_PATH))
    print("=" * 80)

    model = load_pickle(MODEL_PATH)
    scaler = load_pickle(SCALER_PATH)
    metadata = load_json(METADATA_PATH)

    print("=" * 80)
    print("MODEL FILES LOADED SUCCESSFULLY")
    print("METADATA KEYS:", list(metadata.keys()))
    print("=" * 80)

except FileNotFoundError as error:
    print("=" * 80)
    print("MODEL FILE ERROR")
    print("=" * 80)
    print(error)
    print("=" * 80)

    model = None
    scaler = None
    metadata = None

except Exception as error:
    print("=" * 80)
    print("MODEL LOADING ERROR")
    print("=" * 80)
    print(error)
    print("=" * 80)

    model = None
    scaler = None
    metadata = None


# ============================================================
# Metadata setup
# ============================================================

if metadata is not None:
    if "safe_feature_columns" in metadata:
        SAFE_FEATURE_COLUMNS = metadata.get("safe_feature_columns", [])
        ORIGINAL_FEATURE_COLUMNS = metadata.get(
            "original_feature_columns",
            SAFE_FEATURE_COLUMNS,
        )
        SAFE_TO_ORIGINAL_FEATURE_MAP = metadata.get(
            "safe_to_original_feature_map",
            {col: col for col in SAFE_FEATURE_COLUMNS},
        )
        ORIGINAL_TO_SAFE_FEATURE_MAP = metadata.get(
            "original_to_safe_feature_map",
            {col: col for col in ORIGINAL_FEATURE_COLUMNS},
        )

    elif "feature_columns" in metadata:
        SAFE_FEATURE_COLUMNS = metadata.get("feature_columns", [])
        ORIGINAL_FEATURE_COLUMNS = metadata.get("feature_columns", [])
        SAFE_TO_ORIGINAL_FEATURE_MAP = {
            col: col for col in SAFE_FEATURE_COLUMNS
        }
        ORIGINAL_TO_SAFE_FEATURE_MAP = {
            col: col for col in ORIGINAL_FEATURE_COLUMNS
        }

    else:
        SAFE_FEATURE_COLUMNS = []
        ORIGINAL_FEATURE_COLUMNS = []
        SAFE_TO_ORIGINAL_FEATURE_MAP = {}
        ORIGINAL_TO_SAFE_FEATURE_MAP = {}

    # Main fix:
    # If metadata does not contain encoding_maps, use the training-script maps.
    ENCODING_MAPS = metadata.get("encoding_maps", {})
    if not ENCODING_MAPS:
        ENCODING_MAPS = {
            key: value
            for key, value in DEFAULT_ENCODING_MAPS.items()
            if key in ORIGINAL_FEATURE_COLUMNS
        }

    TARGET_INVERSE_MAP = metadata.get("target_inverse_map", {})

    if not TARGET_INVERSE_MAP:
        TARGET_INVERSE_MAP = metadata.get("label_inverse_map", {})

    if not TARGET_INVERSE_MAP:
        TARGET_INVERSE_MAP = metadata.get("class_map", {})

    if not TARGET_INVERSE_MAP:
        TARGET_INVERSE_MAP = metadata.get("target_names", {})

    if not TARGET_INVERSE_MAP:
        TARGET_INVERSE_MAP = DEFAULT_TARGET_INVERSE_MAP

    TARGET_NAMES = metadata.get("target_names", DEFAULT_TARGET_NAMES)

    BEST_MODEL_NAME = metadata.get(
        "final_model_name",
        metadata.get(
            "best_model_name",
            metadata.get("model_name", "final_stacking_lr_model"),
        ),
    )

else:
    SAFE_FEATURE_COLUMNS = []
    ORIGINAL_FEATURE_COLUMNS = []
    SAFE_TO_ORIGINAL_FEATURE_MAP = {}
    ORIGINAL_TO_SAFE_FEATURE_MAP = {}
    ENCODING_MAPS = {}
    TARGET_INVERSE_MAP = DEFAULT_TARGET_INVERSE_MAP
    TARGET_NAMES = DEFAULT_TARGET_NAMES
    BEST_MODEL_NAME = "No trained model loaded"


# ============================================================
# Preprocessing helpers
# ============================================================

def normalize_text_value(value: Any) -> str:
    return str(value).strip().lower().replace("–", "-").replace("—", "-")


def build_lower_encoding_maps() -> Dict[str, Dict[str, Any]]:
    lower_maps = {}

    for col, mapping in ENCODING_MAPS.items():
        lower_maps[col.strip()] = {
            normalize_text_value(k): v for k, v in mapping.items()
        }

    return lower_maps


ENCODING_MAPS_LOWER = build_lower_encoding_maps()


def check_model_ready():
    if model is None or scaler is None or metadata is None:
        raise RuntimeError(
            "Model is not ready. The backend could not load one or more required files:\n\n"
            f"   {MODEL_PATH}\n"
            f"   {SCALER_PATH}\n"
            f"   {METADATA_PATH}\n\n"
            "Check the terminal output. Any path showing False is the problem.\n\n"
            "Then restart the server:\n\n"
            "   python app.py"
        )

    if not ORIGINAL_FEATURE_COLUMNS:
        raise RuntimeError(
            "Model metadata loaded, but feature columns were not found.\n\n"
            "Your metadata file must contain one of these keys:\n"
            "   feature_columns\n"
            "   safe_feature_columns\n\n"
            "Please check outputs/final_model_metadata.json."
        )


def convert_prediction_to_label(prediction_value: Any) -> str:
    try:
        prediction_int = int(float(prediction_value))
        prediction_key = str(prediction_int)
    except Exception:
        prediction_key = str(prediction_value).strip()
        prediction_int = None

    if TARGET_INVERSE_MAP:
        if prediction_key in TARGET_INVERSE_MAP:
            value = TARGET_INVERSE_MAP[prediction_key]
            return str(value)

        if prediction_int is not None and prediction_int in TARGET_INVERSE_MAP:
            value = TARGET_INVERSE_MAP[prediction_int]
            return str(value)

    if isinstance(TARGET_NAMES, list) and prediction_int is not None:
        if 0 <= prediction_int < len(TARGET_NAMES):
            return str(TARGET_NAMES[prediction_int])

    return str(prediction_value)


def preprocess_input(input_data: Dict[str, Any]) -> pd.DataFrame:
    check_model_ready()

    safe_row = {}

    for original_feature in ORIGINAL_FEATURE_COLUMNS:
        if original_feature not in input_data:
            raise ValueError(f"Missing required input field: {original_feature}")

        value = input_data[original_feature]
        safe_feature = ORIGINAL_TO_SAFE_FEATURE_MAP.get(
            original_feature,
            original_feature,
        )

        if original_feature in ENCODING_MAPS_LOWER:
            normalized_value = normalize_text_value(value)
            mapping = ENCODING_MAPS_LOWER[original_feature]

            if normalized_value not in mapping:
                allowed_values = list(ENCODING_MAPS[original_feature].keys())
                raise ValueError(
                    f"Invalid value for '{original_feature}': '{value}'. "
                    f"Allowed values are: {allowed_values}"
                )

            safe_row[safe_feature] = mapping[normalized_value]

        else:
            try:
                safe_row[safe_feature] = float(value)
            except Exception:
                raise ValueError(
                    f"Feature '{original_feature}' must be numeric, but got: {value}. "
                    "This means the field was not found in ENCODING_MAPS. "
                    "Add it to DEFAULT_ENCODING_MAPS or retrain metadata with encoding_maps."
                )

    input_df = pd.DataFrame([safe_row], columns=SAFE_FEATURE_COLUMNS)

    input_scaled = scaler.transform(input_df)
    input_scaled_df = pd.DataFrame(input_scaled, columns=SAFE_FEATURE_COLUMNS)

    return input_scaled_df


# ============================================================
# Natural explanation helpers
# ============================================================

def contains_any(text: str, keywords: List[str]) -> bool:
    return any(keyword in text for keyword in keywords)


def get_health_factor_name(question: str) -> str:
    text = str(question).lower()

    if contains_any(text, ["sleep", "slept", "bed", "rest"]):
        return "Sleep habit"

    if contains_any(text, ["stress", "anxious", "anxiety", "pressure", "mental"]):
        return "Stress level"

    if contains_any(text, ["diet", "food", "meal", "fast food", "junk", "sugary", "breakfast"]):
        return "Diet pattern"

    if contains_any(text, ["water", "hydration", "drink"]):
        return "Hydration"

    if contains_any(text, ["exercise", "activity", "physical", "sport", "walk", "workout"]):
        return "Physical activity"

    if contains_any(text, ["age"]):
        return "Age group"

    if contains_any(text, ["gender"]):
        return "Gender"

    if contains_any(text, ["study", "year", "postgraduate"]):
        return "Study level"

    return str(question)


def get_factor_advice(question: str, answer: Any) -> str:
    question_text = str(question).lower()
    answer_text = str(answer).lower()
    combined_text = f"{question_text} {answer_text}"

    if contains_any(combined_text, ["sleep", "slept", "bed", "rest"]):
        if contains_any(answer_text, ["less", "5", "4", "3", "poor", "low"]):
            return "Try to maintain 7-8 hours of sleep daily because poor sleep can affect energy, focus, and wellness."
        return "Keep your sleep routine stable because regular sleep supports better health."

    if contains_any(combined_text, ["stress", "anxious", "anxiety", "pressure", "mental"]):
        if contains_any(answer_text, ["often", "always", "high", "yes", "bad", "poor"]):
            return "Your stress response may be affecting the result. Short breaks, breathing exercises, and better study planning can help."
        return "Your stress level was considered. Continue managing stress with rest and balanced routines."

    if contains_any(combined_text, ["diet", "food", "meal", "fast food", "junk", "sugary", "breakfast"]):
        if contains_any(answer_text, ["daily", "often", "always", "skip", "fast", "sugary", "rarely", "never"]):
            return "Your eating pattern may need improvement. Try balanced meals and reduce skipped meals, fast food, or sugary drinks."
        return "Your diet pattern supports the prediction. Balanced meals help keep health stable."

    if contains_any(combined_text, ["water", "hydration", "drink"]):
        if contains_any(answer_text, ["less", "3", "1", "2", "low"]):
            return "Your water intake may be low. Try drinking water regularly during classes, study time, and warm weather."
        return "Your hydration habit was considered. Good hydration supports overall wellness."

    if contains_any(combined_text, ["exercise", "activity", "physical", "sport", "walk", "workout"]):
        if contains_any(answer_text, ["rarely", "never", "low", "no"]):
            return "Low physical activity may be affecting the result. Add walking, stretching, or light exercise a few times per week."
        return "Your physical activity helped the result. Staying active supports better health."

    return "This answer contributed to the prediction together with your other lifestyle and health responses."


def get_habit_explanation(question: str, answer: Any) -> str:
    question_text = str(question).lower()
    answer_text = str(answer).lower()
    combined_text = f"{question_text} {answer_text}"

    if contains_any(combined_text, ["sleep", "slept", "bed", "rest"]):
        if contains_any(answer_text, ["less", "low", "poor", "bad", "5", "4", "3"]):
            return (
                "Your sleep habit seems low, so you should try to maintain "
                "7-8 hours of sleep daily. Better sleep can support energy, focus, "
                "and overall health."
            )

        return (
            "Your sleep habit was one of the things I considered. Keeping a regular "
            "sleep routine can help maintain better health."
        )

    if contains_any(combined_text, ["stress", "anxious", "anxiety", "pressure", "mental"]):
        if contains_any(answer_text, ["high", "often", "always", "yes", "bad", "poor"]):
            return (
                "Your stress level seems high, so taking short breaks, doing breathing "
                "exercises, planning your study time, and keeping a stable routine may help."
            )

        return (
            "Your stress level was also considered. Managing stress with rest, planning, "
            "and short breaks can support better health."
        )

    if contains_any(combined_text, ["diet", "food", "meal", "fast food", "junk", "sugary", "breakfast"]):
        if contains_any(answer_text, ["poor", "bad", "fast", "junk", "sugary", "skip", "often", "always"]):
            return (
                "Your eating habit may need improvement. Try to reduce fast food or sugary "
                "items and eat balanced meals more regularly."
            )

        return (
            "Your diet pattern was included in the prediction. A balanced diet and regular "
            "meals can help keep your health condition stable."
        )

    if contains_any(combined_text, ["water", "hydration", "drink"]):
        if contains_any(answer_text, ["less", "low", "poor", "3", "2", "1"]):
            return (
                "Your water intake seems low, so try to drink more water throughout the day, "
                "especially during classes, study time, and warm weather."
            )

        return (
            "Your hydration habit was considered. Drinking enough water regularly helps "
            "support your overall wellness."
        )

    if contains_any(combined_text, ["exercise", "activity", "physical", "sport", "walk", "workout"]):
        if contains_any(answer_text, ["rarely", "never", "low", "no", "poor"]):
            return (
                "Your physical activity seems low, so try to add light activity like walking, "
                "stretching, or simple exercise a few times per week."
            )

        return (
            "Your physical activity was part of the prediction. Staying active regularly can "
            "help improve your overall health condition."
        )

    return ""


def build_natural_explanation(input_data: Dict[str, Any], prediction_label: str) -> str:
    useful_messages = []

    for question, answer in input_data.items():
        message = get_habit_explanation(question, answer)

        if message and message not in useful_messages:
            useful_messages.append(message)

    if len(useful_messages) == 0:
        useful_messages.append(
            "I looked at your submitted lifestyle and health-related answers to understand "
            "your overall health pattern."
        )

    explanation = (
        f"I predicted your health condition as {prediction_label}. "
        "I made this prediction based on your submitted lifestyle and student health answers. "
    )

    explanation += " ".join(useful_messages[:4])

    explanation += (
        " This result is an AI-based prediction, so it should be used as guidance only, "
        "not as a medical diagnosis."
    )

    return explanation


# ============================================================
# SHAP/LIME-style explainability helpers
# ============================================================

def get_model_probabilities(input_df: pd.DataFrame) -> np.ndarray:
    if not hasattr(model, "predict_proba"):
        prediction = int(model.predict(input_df)[0])
        probs = np.zeros(len(DEFAULT_TARGET_NAMES))
        if 0 <= prediction < len(probs):
            probs[prediction] = 1.0
        return probs

    return model.predict_proba(input_df)[0]


def load_global_importance_values() -> Dict[str, float]:
    importance = {}

    possible_files = [
        GLOBAL_SHAP_CSV_PATH,
        GLOBAL_FEATURE_IMPORTANCE_CSV_PATH,
    ]

    for path in possible_files:
        if not os.path.exists(path):
            continue

        try:
            df = pd.read_csv(path)

            feature_col = None
            value_col = None

            for candidate in ["original_feature", "feature", "safe_feature"]:
                if candidate in df.columns:
                    feature_col = candidate
                    break

            for candidate in ["mean_abs_shap", "importance"]:
                if candidate in df.columns:
                    value_col = candidate
                    break

            if not feature_col or not value_col:
                continue

            for _, row in df.iterrows():
                feature_name = str(row[feature_col])
                value = float(row[value_col])
                importance[feature_name] = value

            if importance:
                return importance

        except Exception as error:
            print("Could not read importance file:", path)
            print("Reason:", error)

    return importance


def build_lime_style_local_explanation(
    processed_input: pd.DataFrame,
    prediction_int: int,
    input_data: Dict[str, Any],
    samples: int = 220,
) -> Dict[str, Any]:
    rng = np.random.default_rng(42)

    x = processed_input.values[0].astype(float)
    n_features = len(SAFE_FEATURE_COLUMNS)

    if n_features == 0:
        return {
            "method": "lime_style_local_surrogate",
            "available": False,
            "reason": "No feature columns found.",
            "factors": [],
        }

    noise = rng.normal(loc=0.0, scale=0.35, size=(samples, n_features))
    perturbed = x + noise
    perturbed[0] = x

    perturbed_df = pd.DataFrame(perturbed, columns=SAFE_FEATURE_COLUMNS)

    if hasattr(model, "predict_proba"):
        probabilities = model.predict_proba(perturbed_df)[:, prediction_int]
    else:
        probabilities = model.predict(perturbed_df)

    distances = np.linalg.norm(perturbed - x, axis=1)
    kernel_width = np.sqrt(n_features) * 0.75
    weights = np.exp(-(distances ** 2) / (kernel_width ** 2))

    try:
        from sklearn.linear_model import Ridge

        surrogate = Ridge(alpha=1.0, random_state=42)
        surrogate.fit(perturbed, probabilities, sample_weight=weights)
        coefficients = surrogate.coef_

    except Exception:
        coefficients = np.zeros(n_features)

    max_abs = float(np.max(np.abs(coefficients))) if len(coefficients) else 0.0
    if max_abs == 0:
        max_abs = 1.0

    factors = []

    for safe_feature, coefficient in zip(SAFE_FEATURE_COLUMNS, coefficients):
        original_feature = SAFE_TO_ORIGINAL_FEATURE_MAP.get(safe_feature, safe_feature)
        answer = input_data.get(original_feature, "")

        impact_score = abs(float(coefficient))
        impact_percent = int(round((impact_score / max_abs) * 100))

        direction = "supports_result" if coefficient >= 0 else "reduces_result"

        factors.append({
            "feature": original_feature,
            "factor": get_health_factor_name(original_feature),
            "answer": answer,
            "impact": impact_score,
            "impact_percent": impact_percent,
            "direction": direction,
            "effect_text": (
                "This answer pushed the model toward this result."
                if direction == "supports_result"
                else "This answer slightly reduced the model's confidence in this result."
            ),
            "advice": get_factor_advice(original_feature, answer),
        })

    factors = sorted(factors, key=lambda item: item["impact"], reverse=True)

    return {
        "method": "lime_style_local_surrogate",
        "available": True,
        "description": (
            "LIME-style local explanation showing which answers most influenced "
            "this user's prediction."
        ),
        "factors": factors[:7],
    }


def build_shap_style_sensitivity_explanation(
    processed_input: pd.DataFrame,
    prediction_int: int,
    input_data: Dict[str, Any],
) -> Dict[str, Any]:
    x = processed_input.copy()
    base_probability = float(get_model_probabilities(x)[prediction_int])

    global_importance = load_global_importance_values()
    factors = []

    for safe_feature in SAFE_FEATURE_COLUMNS:
        original_feature = SAFE_TO_ORIGINAL_FEATURE_MAP.get(safe_feature, safe_feature)

        changed = x.copy()
        changed.loc[0, safe_feature] = 0.0

        changed_probability = float(get_model_probabilities(changed)[prediction_int])
        local_change = base_probability - changed_probability

        global_value = float(global_importance.get(original_feature, 0.0))
        local_value = abs(local_change)

        combined_impact = local_value + (global_value * 0.15)

        answer = input_data.get(original_feature, "")

        factors.append({
            "feature": original_feature,
            "factor": get_health_factor_name(original_feature),
            "answer": answer,
            "local_probability_change": float(local_change),
            "global_importance": global_value,
            "impact": float(combined_impact),
            "direction": "supports_result" if local_change >= 0 else "reduces_result",
            "effect_text": (
                "This factor increased the model's confidence in this result."
                if local_change >= 0
                else "This factor reduced the model's confidence in this result."
            ),
            "advice": get_factor_advice(original_feature, answer),
        })

    max_impact = max([item["impact"] for item in factors], default=1.0)
    if max_impact == 0:
        max_impact = 1.0

    for item in factors:
        item["impact_percent"] = int(round((item["impact"] / max_impact) * 100))

    factors = sorted(factors, key=lambda item: item["impact"], reverse=True)

    return {
        "method": "shap_style_probability_sensitivity",
        "available": True,
        "description": (
            "SHAP-style explanation showing which health factors changed the "
            "prediction confidence the most."
        ),
        "uses_global_shap_file": os.path.exists(GLOBAL_SHAP_CSV_PATH),
        "base_prediction_probability": base_probability,
        "factors": factors[:7],
    }


def build_user_friendly_reasoning(
    prediction_label: str,
    shap_explanation: Dict[str, Any],
    lime_explanation: Dict[str, Any],
) -> str:
    shap_factors = shap_explanation.get("factors", [])
    lime_factors = lime_explanation.get("factors", [])

    factor_names = []

    for item in shap_factors[:3]:
        name = item.get("factor")
        if name and name not in factor_names:
            factor_names.append(name)

    for item in lime_factors[:3]:
        name = item.get("factor")
        if name and name not in factor_names:
            factor_names.append(name)

    if not factor_names:
        return (
            f"The model predicted your health condition as {prediction_label}. "
            "It made this decision by comparing your submitted lifestyle answers "
            "with the patterns it learned during training."
        )

    if len(factor_names) == 1:
        factor_text = factor_names[0]
    elif len(factor_names) == 2:
        factor_text = f"{factor_names[0]} and {factor_names[1]}"
    else:
        factor_text = ", ".join(factor_names[:-1]) + f", and {factor_names[-1]}"

    return (
        f"The model predicted your health condition as {prediction_label}. "
        f"The strongest reasons behind this result were {factor_text}. "
        "The SHAP-style section shows which factors changed the model confidence, "
        "and the LIME-style section explains which answers locally influenced this exact prediction."
    )


def build_explainability(
    processed_input: pd.DataFrame,
    input_data: Dict[str, Any],
    prediction_int: int,
    prediction_label: str,
) -> Dict[str, Any]:
    shap_explanation = build_shap_style_sensitivity_explanation(
        processed_input,
        prediction_int,
        input_data,
    )

    lime_explanation = build_lime_style_local_explanation(
        processed_input,
        prediction_int,
        input_data,
    )

    summary = build_user_friendly_reasoning(
        prediction_label,
        shap_explanation,
        lime_explanation,
    )

    return {
        "summary": summary,
        "shap": shap_explanation,
        "lime": lime_explanation,
        "important_note": (
            "This explanation helps users understand model behavior. "
            "It is not a medical diagnosis."
        ),
    }


# ============================================================
# Prediction response
# ============================================================

def prediction_response(input_data: Dict[str, Any]) -> Dict[str, Any]:
    check_model_ready()

    processed_input = preprocess_input(input_data)

    prediction = model.predict(processed_input)[0]
    prediction_int = int(prediction)
    prediction_label = convert_prediction_to_label(prediction)

    explanation_text = build_natural_explanation(input_data, prediction_label)

    response = {
        "model_used": BEST_MODEL_NAME,
        "prediction_class": prediction_int,
        "prediction_label": prediction_label,
        "explanation": explanation_text,
    }

    if hasattr(model, "predict_proba"):
        probabilities = model.predict_proba(processed_input)[0]

        response["probabilities"] = {}

        for i, prob in enumerate(probabilities):
            label = convert_prediction_to_label(i)
            response["probabilities"][label] = float(prob)

        response["confidence"] = float(np.max(probabilities))

    response["explainability"] = build_explainability(
        processed_input=processed_input,
        input_data=input_data,
        prediction_int=prediction_int,
        prediction_label=prediction_label,
    )

    return response


# ============================================================
# Routes
# ============================================================

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Health Condition Prediction API",
        "model_loaded": model is not None,
        "scaler_loaded": scaler is not None,
        "metadata_loaded": metadata is not None,
        "model_used": BEST_MODEL_NAME,
        "server_url": "http://127.0.0.1:8000",
        "endpoints": {
            "GET /health": "Check server and model status",
            "GET /schema": "See required input fields and allowed values",
            "POST /predict": "Send JSON input and get prediction explanation",
        },
        "required_files": {
            "model": MODEL_PATH,
            "scaler": SCALER_PATH,
            "metadata": METADATA_PATH,
        },
        "explainability": {
            "shap_style": "Available in /predict result.explainability.shap",
            "lime_style": "Available in /predict result.explainability.lime",
        },
        "important_note": (
            "If model_loaded is false, check that the required files exist inside outputs/, "
            "then restart python app.py."
        ),
    })


@app.route("/health", methods=["GET"])
def health():
    metadata_keys = list(metadata.keys()) if metadata is not None else []

    return jsonify({
        "status": "ok" if model is not None and scaler is not None and metadata is not None else "model_not_loaded",
        "model_loaded": model is not None,
        "scaler_loaded": scaler is not None,
        "metadata_loaded": metadata is not None,
        "model_used": BEST_MODEL_NAME,
        "feature_count": len(ORIGINAL_FEATURE_COLUMNS),
        "metadata_keys": metadata_keys,
        "has_encoding_maps_from_metadata": "encoding_maps" in metadata_keys,
        "has_encoding_maps_active": bool(ENCODING_MAPS),
        "has_global_shap_csv": os.path.exists(GLOBAL_SHAP_CSV_PATH),
        "has_global_feature_importance_csv": os.path.exists(GLOBAL_FEATURE_IMPORTANCE_CSV_PATH),
        "required_files": {
            "model": MODEL_PATH,
            "scaler": SCALER_PATH,
            "metadata": METADATA_PATH,
        },
        "absolute_paths": {
            "model": os.path.abspath(MODEL_PATH),
            "scaler": os.path.abspath(SCALER_PATH),
            "metadata": os.path.abspath(METADATA_PATH),
            "global_shap_csv": os.path.abspath(GLOBAL_SHAP_CSV_PATH),
            "global_feature_importance_csv": os.path.abspath(GLOBAL_FEATURE_IMPORTANCE_CSV_PATH),
        },
        "files_exist": {
            "model": os.path.exists(MODEL_PATH),
            "scaler": os.path.exists(SCALER_PATH),
            "metadata": os.path.exists(METADATA_PATH),
            "global_shap_csv": os.path.exists(GLOBAL_SHAP_CSV_PATH),
            "global_feature_importance_csv": os.path.exists(GLOBAL_FEATURE_IMPORTANCE_CSV_PATH),
        },
        "fix_if_not_loaded": "Check file names/paths, then restart python app.py.",
    })


@app.route("/schema", methods=["GET"])
def schema():
    try:
        check_model_ready()

        input_schema = {}

        for original_feature in ORIGINAL_FEATURE_COLUMNS:
            if original_feature in ENCODING_MAPS:
                input_schema[original_feature] = {
                    "type": "category",
                    "allowed_values": list(ENCODING_MAPS[original_feature].keys()),
                }
            else:
                input_schema[original_feature] = {
                    "type": "number",
                }

        example_request = {}

        for original_feature in ORIGINAL_FEATURE_COLUMNS:
            if original_feature in ENCODING_MAPS:
                allowed = list(ENCODING_MAPS[original_feature].keys())
                example_request[original_feature] = allowed[0] if allowed else ""
            else:
                example_request[original_feature] = 0

        return jsonify({
            "success": True,
            "required_fields": ORIGINAL_FEATURE_COLUMNS,
            "input_schema": input_schema,
            "example_request": example_request,
            "metadata_warning": (
                "encoding_maps not found in metadata, so backend is using DEFAULT_ENCODING_MAPS fallback."
                if "encoding_maps" not in list(metadata.keys()) else ""
            ),
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e),
        }), 400


@app.route("/predict", methods=["POST"])
def predict():
    try:
        check_model_ready()

        input_data = request.get_json(force=True)

        if not isinstance(input_data, dict):
            return jsonify({
                "success": False,
                "error": "Request body must be a JSON object.",
            }), 400

        result = prediction_response(input_data)

        return jsonify({
            "success": True,
            "result": result,
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e),
        }), 400


# ============================================================
# Run server
# ============================================================

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=8000,
        debug=True,
        use_reloader=False,
    )