# ============================================================
# train_model.py
# HEALTH CONDITION PREDICTION - FINAL UPDATED TRAINING SCRIPT
# Trains all individual models for comparison
# Removes Bagging Decision Tree completely
# Removes Soft Voting completely
#
# Final ensemble:
# Extra Trees + XGBoost + LightGBM + Random Forest + CatBoost
# -> Logistic Regression Meta-Classifier
# ============================================================

import os
import json
import pickle
import warnings

import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

from sklearn.model_selection import (
    train_test_split,
    StratifiedKFold,
    RandomizedSearchCV,
    learning_curve,
)

from sklearn.preprocessing import StandardScaler

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    classification_report,
    confusion_matrix,
    ConfusionMatrixDisplay,
)

from sklearn.ensemble import (
    RandomForestClassifier,
    ExtraTreesClassifier,
    GradientBoostingClassifier,
    HistGradientBoostingClassifier,
    AdaBoostClassifier,
    StackingClassifier,
)

from sklearn.tree import DecisionTreeClassifier
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import GaussianNB
from sklearn.neural_network import MLPClassifier

from xgboost import XGBClassifier
from lightgbm import LGBMClassifier
from catboost import CatBoostClassifier

from imblearn.over_sampling import SMOTEN


# ============================================================
# Settings
# ============================================================

warnings.filterwarnings("ignore")

RANDOM_STATE = 42
np.random.seed(RANDOM_STATE)

DATASET_PATH = "dataset.csv"
OUTPUT_DIR = "outputs"
os.makedirs(OUTPUT_DIR, exist_ok=True)

N_ITER = 40

TARGET_COL = "How would you rate your overall health condition?"

TARGET_NAMES = [
    "Very Poor",
    "Poor",
    "Average",
    "Good",
    "Very Good",
]

FINAL_MODEL_NAME = "Stacking LR Meta Ensemble"

FINAL_STACKING_BASE_MODELS = [
    "Extra Trees",
    "XGBoost",
    "LightGBM",
    "Random Forest",
    "CatBoost",
]


# ============================================================
# Encoding maps
# ============================================================

ENCODING_MAPS = {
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

    TARGET_COL: {
        "Very poor": 0,
        "Very Poor": 0,
        "Poor": 1,
        "Average": 2,
        "Good": 3,
        "Very good": 4,
        "Very Good": 4,
    },
}


# ============================================================
# Helper functions
# ============================================================

def normalize_text_value(value):
    return str(value).strip().lower()


def build_lower_encoding_maps():
    lower_maps = {}

    for col, mapping in ENCODING_MAPS.items():
        lower_maps[col.strip()] = {
            normalize_text_value(k): v for k, v in mapping.items()
        }

    return lower_maps


def should_drop_column(col_name):
    col = str(col_name).strip().lower()

    drop_keywords = [
        "timestamp",
        "university",
        "daily eating routine",
        "describe your daily eating",
        "আপনি সাধারণত",
        "skipped meals recently",
        "main reasons",
        "আপনি কি সম্প্রতি",
    ]

    return any(keyword.lower() in col for keyword in drop_keywords)


def clean_and_encode_dataframe(df):
    df_clean = df.copy()
    df_clean.columns = df_clean.columns.str.strip()

    drop_cols = [col for col in df_clean.columns if should_drop_column(col)]
    df_clean = df_clean.drop(columns=drop_cols, errors="ignore")

    print("\nDropped unnecessary columns:")
    for col in drop_cols:
        print("-", col)

    for col in df_clean.select_dtypes(include="object").columns:
        df_clean[col] = df_clean[col].astype(str).str.strip()

    df_encoded = df_clean.copy()

    for col in df_encoded.select_dtypes(include="object").columns:
        df_encoded[col] = df_encoded[col].astype(str).str.strip().str.lower()

    encoding_maps_lower = build_lower_encoding_maps()

    for col, mapping in encoding_maps_lower.items():
        if col in df_encoded.columns:
            df_encoded[col] = df_encoded[col].map(mapping)
            print(f"Encoded: {col}")
        else:
            print(f"Column not found: {col}")

    print("\nNaN check after encoding:")

    for col in df_encoded.columns:
        nan_count = df_encoded[col].isna().sum()

        if nan_count > 0:
            print(f"{col}: {nan_count} NaN values")

            if col in df_clean.columns:
                print("Unmapped values:", df_clean[col][df_encoded[col].isna()].unique()[:10])

    before_drop = df_encoded.shape[0]
    df_encoded = df_encoded.dropna()
    after_drop = df_encoded.shape[0]

    print(f"\nDropped rows due to NaN: {before_drop - after_drop}")
    print("Final encoded shape:", df_encoded.shape)

    return df_encoded


def make_safe_feature_names(original_feature_columns):
    safe_feature_columns = [
        f"feature_{i}" for i in range(len(original_feature_columns))
    ]

    safe_to_original = dict(zip(safe_feature_columns, original_feature_columns))
    original_to_safe = dict(zip(original_feature_columns, safe_feature_columns))

    return safe_feature_columns, safe_to_original, original_to_safe


def make_json_safe(value):
    if isinstance(value, dict):
        return {str(k): make_json_safe(v) for k, v in value.items()}

    if isinstance(value, list):
        return [make_json_safe(v) for v in value]

    if isinstance(value, tuple):
        return [make_json_safe(v) for v in value]

    if isinstance(value, np.ndarray):
        return value.tolist()

    if isinstance(value, (np.integer, np.int64, np.int32)):
        return int(value)

    if isinstance(value, (np.floating, np.float64, np.float32)):
        return float(value)

    if isinstance(value, float) and pd.isna(value):
        return None

    return value


def remove_old_output_files():
    old_files = [
        "final_stacking_lr_model.pkl",
        "final_all_models.pkl",
        "final_base_models.pkl",
        "final_scaler.pkl",
        "final_model_results.csv",
        "final_model_results.json",
        "final_model_metadata.json",
        "final_model_comparison.png",
        "final_f1_score_comparison.png",
        "final_stacking_lr_confusion_matrix.png",
        "final_stacking_lr_learning_curve.png",
        "final_feature_importance.png",
        "final_feature_importance.csv",
        "final_shap_feature_importance.png",
        "final_shap_feature_importance.csv",
        "final_lime_explanation.png",
        "final_lime_explanation.html",
    ]

    for filename in old_files:
        path = os.path.join(OUTPUT_DIR, filename)

        if os.path.exists(path):
            os.remove(path)
            print(f"Removed old file: {path}")


def make_predict_proba_function(model, feature_columns):
    def predict_proba_wrapper(data):
        if isinstance(data, pd.DataFrame):
            data_df = data.copy()
        else:
            data_df = pd.DataFrame(data, columns=feature_columns)

        return model.predict_proba(data_df)

    return predict_proba_wrapper


# ============================================================
# Plot and explanation functions
# ============================================================

def save_model_comparison(results_df):
    metrics = ["Accuracy", "Precision", "Recall", "F1-Score"]

    plot_df = results_df[metrics].copy()
    plot_df = plot_df.sort_values("F1-Score", ascending=False)

    plt.figure(figsize=(16, 8))

    x = np.arange(len(plot_df.index))
    width = 0.2

    for i, metric in enumerate(metrics):
        plt.bar(x + i * width, plot_df[metric], width, label=metric)

    plt.xticks(x + width * 1.5, plot_df.index, rotation=70, ha="right")
    plt.ylabel("Score")
    plt.title("Final Model Comparison")
    plt.legend()
    plt.tight_layout()

    path = os.path.join(OUTPUT_DIR, "final_model_comparison.png")
    plt.savefig(path, dpi=300, bbox_inches="tight")
    plt.close()

    print(f"Saved: {path}")


def save_f1_score_comparison(results_df):
    f1_scores = results_df["F1-Score"].sort_values(ascending=True)

    plt.figure(figsize=(12, 8))
    plt.barh(f1_scores.index, f1_scores.values)

    plt.xlabel("F1-Score")
    plt.ylabel("Model")
    plt.title("F1-Score Comparison of All Models")
    plt.tight_layout()

    path = os.path.join(OUTPUT_DIR, "final_f1_score_comparison.png")
    plt.savefig(path, dpi=300, bbox_inches="tight")
    plt.close()

    print(f"Saved: {path}")


def save_confusion_matrix(y_test, y_pred, model_name):
    cm = confusion_matrix(y_test, y_pred)

    fig, ax = plt.subplots(figsize=(8, 6))
    disp = ConfusionMatrixDisplay(
        confusion_matrix=cm,
        display_labels=TARGET_NAMES,
    )
    disp.plot(ax=ax, values_format="d")

    plt.title(f"Confusion Matrix - {model_name}")
    plt.tight_layout()

    path = os.path.join(OUTPUT_DIR, "final_stacking_lr_confusion_matrix.png")
    plt.savefig(path, dpi=300, bbox_inches="tight")
    plt.close()

    print(f"Saved: {path}")


def save_learning_curve(model, X_train, y_train, model_name, cv):
    train_sizes, train_scores, val_scores = learning_curve(
        estimator=model,
        X=X_train,
        y=y_train,
        cv=cv,
        scoring="f1_macro",
        n_jobs=-1,
        train_sizes=np.linspace(0.1, 1.0, 5),
    )

    train_mean = np.mean(train_scores, axis=1)
    val_mean = np.mean(val_scores, axis=1)

    plt.figure(figsize=(9, 6))
    plt.plot(train_sizes, train_mean, marker="o", label="Training F1")
    plt.plot(train_sizes, val_mean, marker="o", label="Validation F1")

    plt.xlabel("Training Set Size")
    plt.ylabel("F1-Score")
    plt.title(f"Learning Curve - {model_name}")
    plt.legend()
    plt.tight_layout()

    path = os.path.join(OUTPUT_DIR, "final_stacking_lr_learning_curve.png")
    plt.savefig(path, dpi=300, bbox_inches="tight")
    plt.close()

    print(f"Saved: {path}")

    final_train_f1 = train_mean[-1]
    final_val_f1 = val_mean[-1]
    gap = final_train_f1 - final_val_f1

    print(f"Final Training F1:   {final_train_f1:.4f}")
    print(f"Final Validation F1: {final_val_f1:.4f}")
    print(f"F1 Gap:              {gap * 100:.2f}%")

    return {
        "final_training_f1": float(final_train_f1),
        "final_validation_f1": float(final_val_f1),
        "f1_gap_percent": float(gap * 100),
    }


def save_feature_importance(model, safe_feature_columns, safe_to_original, model_name):
    if not hasattr(model, "feature_importances_"):
        print(f"Feature importance not available for {model_name}.")
        return False

    importances = model.feature_importances_

    importance_df = pd.DataFrame({
        "safe_feature": safe_feature_columns,
        "original_feature": [safe_to_original[col] for col in safe_feature_columns],
        "importance": importances,
    })

    importance_df = importance_df.sort_values("importance", ascending=False)

    csv_path = os.path.join(OUTPUT_DIR, "final_feature_importance.csv")
    importance_df.to_csv(csv_path, index=False)

    plot_df = importance_df.head(10).sort_values("importance", ascending=True)

    plt.figure(figsize=(10, 7))
    plt.barh(plot_df["original_feature"], plot_df["importance"])
    plt.xlabel("Importance")
    plt.ylabel("Feature")
    plt.title(f"Top 10 Feature Importance - {model_name}")
    plt.tight_layout()

    path = os.path.join(OUTPUT_DIR, "final_feature_importance.png")
    plt.savefig(path, dpi=300, bbox_inches="tight")
    plt.close()

    print(f"Saved: {path}")
    print(f"Saved: {csv_path}")

    return True


def save_shap_explanation(model, X_train, X_test, feature_columns, safe_to_original, model_name):
    try:
        import shap

        if not hasattr(model, "predict_proba"):
            print("SHAP skipped because model does not support predict_proba.")
            return False

        predict_fn = make_predict_proba_function(model, feature_columns)

        background_X = X_train.sample(
            min(30, len(X_train)),
            random_state=RANDOM_STATE,
        )

        sample_X = X_test.sample(
            min(30, len(X_test)),
            random_state=RANDOM_STATE,
        )

        explainer = shap.KernelExplainer(
            predict_fn,
            background_X,
        )

        shap_values = explainer.shap_values(
            sample_X,
            nsamples=100,
        )

        if isinstance(shap_values, list):
            mean_abs_shap = np.mean(
                [np.mean(np.abs(class_values), axis=0) for class_values in shap_values],
                axis=0,
            )
        else:
            values = np.array(shap_values)

            if values.ndim == 3:
                mean_abs_shap = np.mean(np.abs(values), axis=(0, 2))
            else:
                mean_abs_shap = np.mean(np.abs(values), axis=0)

        shap_df = pd.DataFrame({
            "safe_feature": feature_columns,
            "original_feature": [safe_to_original[col] for col in feature_columns],
            "mean_abs_shap": mean_abs_shap,
        })

        shap_df = shap_df.sort_values("mean_abs_shap", ascending=False)

        csv_path = os.path.join(OUTPUT_DIR, "final_shap_feature_importance.csv")
        shap_df.to_csv(csv_path, index=False)

        plot_df = shap_df.head(10).sort_values("mean_abs_shap", ascending=True)

        plt.figure(figsize=(10, 7))
        plt.barh(plot_df["original_feature"], plot_df["mean_abs_shap"])
        plt.xlabel("Mean Absolute SHAP Value")
        plt.ylabel("Feature")
        plt.title(f"Top 10 SHAP Feature Importance - {model_name}")
        plt.tight_layout()

        path = os.path.join(OUTPUT_DIR, "final_shap_feature_importance.png")
        plt.savefig(path, dpi=300, bbox_inches="tight")
        plt.close()

        print(f"Saved: {path}")
        print(f"Saved: {csv_path}")

        return True

    except Exception as e:
        print("Could not save SHAP explanation.")
        print("Reason:", e)
        return False


def save_lime_explanation(model, X_train, X_test, feature_columns, safe_to_original, model_name):
    try:
        from lime.lime_tabular import LimeTabularExplainer

        if not hasattr(model, "predict_proba"):
            print("LIME skipped because model does not support predict_proba.")
            return False

        predict_fn = make_predict_proba_function(model, feature_columns)

        original_feature_names = [
            safe_to_original[col] for col in feature_columns
        ]

        explainer = LimeTabularExplainer(
            training_data=X_train.values,
            feature_names=original_feature_names,
            class_names=TARGET_NAMES,
            mode="classification",
            discretize_continuous=True,
            random_state=RANDOM_STATE,
        )

        sample_row = X_test.iloc[0].values

        probabilities = model.predict_proba(
            pd.DataFrame([sample_row], columns=feature_columns)
        )[0]

        predicted_class = int(np.argmax(probabilities))

        explanation = explainer.explain_instance(
            data_row=sample_row,
            predict_fn=predict_fn,
            num_features=min(10, len(feature_columns)),
            labels=[predicted_class],
        )

        html_path = os.path.join(OUTPUT_DIR, "final_lime_explanation.html")
        explanation.save_to_file(html_path)

        fig = explanation.as_pyplot_figure(label=predicted_class)
        plt.title(
            f"LIME Explanation - {model_name}\n"
            f"Predicted Class: {TARGET_NAMES[predicted_class]}"
        )
        plt.tight_layout()

        png_path = os.path.join(OUTPUT_DIR, "final_lime_explanation.png")
        plt.savefig(png_path, dpi=300, bbox_inches="tight")
        plt.close()

        print(f"Saved: {png_path}")
        print(f"Saved: {html_path}")

        return True

    except Exception as e:
        print("Could not save LIME explanation.")
        print("Reason:", e)
        return False


# ============================================================
# Main
# ============================================================

def main():
    if not os.path.exists(DATASET_PATH):
        raise FileNotFoundError(
            f"Dataset file not found: {DATASET_PATH}\n"
            "Please put dataset.csv in the same folder as train_model.py."
        )

    remove_old_output_files()

    df = pd.read_csv(DATASET_PATH)

    print("=" * 70)
    print("DATASET OVERVIEW")
    print("=" * 70)
    print("Dataset shape:", df.shape)

    print("\nMissing values:")
    print(df.isnull().sum())

    print("\nDuplicate rows:", df.duplicated().sum())

    df_encoded = clean_and_encode_dataframe(df)

    if TARGET_COL not in df_encoded.columns:
        raise ValueError(f"Target column not found: {TARGET_COL}")

    X = df_encoded.drop(columns=[TARGET_COL])
    y = df_encoded[TARGET_COL].astype(int)

    non_numeric_cols = X.select_dtypes(include=["object", "string"]).columns.tolist()

    if non_numeric_cols:
        print("\nDropping remaining non-numeric columns:")
        print(non_numeric_cols)
        X = X.drop(columns=non_numeric_cols)

    original_feature_columns = list(X.columns)

    safe_feature_columns, safe_to_original, original_to_safe = make_safe_feature_names(
        original_feature_columns
    )

    X.columns = safe_feature_columns

    print("=" * 70)
    print("FEATURE AND TARGET INFORMATION")
    print("=" * 70)
    print("X shape:", X.shape)
    print("y shape:", y.shape)

    print("\nOriginal class distribution:")
    print(y.value_counts().sort_index())

    # ========================================================
    # Selected preprocessing pipeline:
    # StandardScaler -> SMOTEN -> Train-test split
    # ========================================================

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    X_scaled = pd.DataFrame(
        X_scaled,
        columns=safe_feature_columns,
        index=X.index,
    )

    print("\nScaling completed.")
    print("Scaled X shape:", X_scaled.shape)

    print("=" * 70)
    print("DATA BALANCING USING SMOTEN")
    print("=" * 70)

    smoten = SMOTEN(
        random_state=RANDOM_STATE,
        k_neighbors=5,
    )

    X_balanced, y_balanced = smoten.fit_resample(X_scaled, y)

    X_balanced = pd.DataFrame(
        X_balanced,
        columns=safe_feature_columns,
    )

    y_balanced = pd.Series(y_balanced)

    print("Original shape:", X_scaled.shape)
    print("Balanced shape:", X_balanced.shape)

    print("\nBalanced class distribution:")
    print(y_balanced.value_counts().sort_index())

    X_train, X_test, y_train, y_test = train_test_split(
        X_balanced,
        y_balanced,
        test_size=0.2,
        random_state=RANDOM_STATE,
        stratify=y_balanced,
    )

    print("=" * 70)
    print("TRAIN TEST SPLIT")
    print("=" * 70)
    print("Training set:", X_train.shape)
    print("Testing set:", X_test.shape)

    cv = StratifiedKFold(
        n_splits=5,
        shuffle=True,
        random_state=RANDOM_STATE,
    )

    # ========================================================
    # Train all requested individual models for comparison
    # Bagging Decision Tree removed
    # Soft Voting removed
    # ========================================================

    models_and_params = {
        "Extra Trees": {
            "model": ExtraTreesClassifier(
                random_state=RANDOM_STATE,
                class_weight="balanced",
            ),
            "params": {
                "n_estimators": [100, 200, 300, 500],
                "criterion": ["gini", "entropy", "log_loss"],
                "max_depth": [None, 10, 15, 20, 30],
                "min_samples_split": [2, 5, 10],
                "min_samples_leaf": [1, 2, 4],
                "max_features": ["sqrt", "log2", None],
                "bootstrap": [True, False],
            },
        },

        "XGBoost": {
            "model": XGBClassifier(
                random_state=RANDOM_STATE,
                objective="multi:softprob",
                eval_metric="mlogloss",
                tree_method="hist",
            ),
            "params": {
                "n_estimators": [100, 200, 300],
                "learning_rate": [0.01, 0.03, 0.05, 0.1],
                "max_depth": [3, 4, 5, 6, 8],
                "subsample": [0.7, 0.8, 0.9, 1.0],
                "colsample_bytree": [0.7, 0.8, 0.9, 1.0],
                "gamma": [0, 0.05, 0.1],
                "reg_alpha": [0, 0.01, 0.1],
                "reg_lambda": [0.5, 1, 2, 5],
            },
        },

        "LightGBM": {
            "model": LGBMClassifier(
                random_state=RANDOM_STATE,
                objective="multiclass",
                verbose=-1,
            ),
            "params": {
                "n_estimators": [100, 200, 300],
                "learning_rate": [0.01, 0.03, 0.05, 0.1],
                "num_leaves": [15, 31, 63],
                "max_depth": [-1, 3, 5, 7],
                "min_child_samples": [5, 10, 20],
                "subsample": [0.7, 0.8, 0.9, 1.0],
                "colsample_bytree": [0.7, 0.8, 0.9, 1.0],
                "reg_alpha": [0, 0.01, 0.1],
                "reg_lambda": [0, 0.01, 0.1, 1],
            },
        },

        "Random Forest": {
            "model": RandomForestClassifier(
                random_state=RANDOM_STATE,
                class_weight="balanced",
            ),
            "params": {
                "n_estimators": [100, 200, 300, 500],
                "criterion": ["gini", "entropy", "log_loss"],
                "max_depth": [None, 10, 15, 20, 30],
                "min_samples_split": [2, 5, 10],
                "min_samples_leaf": [1, 2, 4],
                "max_features": ["sqrt", "log2", None],
                "bootstrap": [True, False],
            },
        },

        "CatBoost": {
            "model": CatBoostClassifier(
                random_state=RANDOM_STATE,
                loss_function="MultiClass",
                verbose=0,
                allow_writing_files=False,
            ),
            "params": {
                "iterations": [100, 200, 300],
                "learning_rate": [0.01, 0.03, 0.05, 0.1],
                "depth": [3, 4, 5, 6, 7],
                "l2_leaf_reg": [1, 3, 5, 7, 9],
                "border_count": [32, 64, 128],
            },
        },

        "Gradient Boosting": {
            "model": GradientBoostingClassifier(
                random_state=RANDOM_STATE,
            ),
            "params": {
                "n_estimators": [100, 200, 300],
                "learning_rate": [0.01, 0.03, 0.05, 0.1],
                "max_depth": [2, 3, 4, 5],
                "min_samples_split": [2, 5, 10],
                "min_samples_leaf": [1, 2, 5],
                "subsample": [0.7, 0.8, 0.9, 1.0],
                "max_features": ["sqrt", "log2", None],
            },
        },

        "Hist Gradient Boosting": {
            "model": HistGradientBoostingClassifier(
                random_state=RANDOM_STATE,
            ),
            "params": {
                "learning_rate": [0.01, 0.03, 0.05, 0.1, 0.2],
                "max_iter": [100, 200, 300],
                "max_leaf_nodes": [15, 31, 63],
                "max_depth": [None, 3, 5, 7],
                "l2_regularization": [0.0, 0.01, 0.1, 1.0],
                "min_samples_leaf": [5, 10, 20],
            },
        },

        "KNN": {
            "model": KNeighborsClassifier(),
            "params": {
                "n_neighbors": [3, 5, 7, 9, 11],
                "weights": ["uniform", "distance"],
                "metric": ["euclidean", "manhattan", "minkowski"],
                "p": [1, 2],
            },
        },

        "MLP Neural Network": {
            "model": MLPClassifier(
                random_state=RANDOM_STATE,
                max_iter=3000,
            ),
            "params": {
                "hidden_layer_sizes": [
                    (32,),
                    (64,),
                    (128,),
                    (64, 32),
                    (128, 64),
                    (128, 64, 32),
                ],
                "activation": ["relu", "tanh"],
                "solver": ["adam"],
                "alpha": [0.0001, 0.001, 0.01],
                "learning_rate": ["constant", "adaptive"],
                "learning_rate_init": [0.0005, 0.001, 0.005],
            },
        },

        "SVM": {
            "model": SVC(
                random_state=RANDOM_STATE,
                probability=True,
            ),
            "params": {
                "C": [0.5, 1, 5, 10, 50, 100],
                "gamma": ["scale", "auto", 0.1, 0.05, 0.01],
                "kernel": ["rbf", "poly", "sigmoid"],
                "degree": [2, 3, 4],
            },
        },

        "Decision Tree": {
            "model": DecisionTreeClassifier(
                random_state=RANDOM_STATE,
                class_weight="balanced",
            ),
            "params": {
                "criterion": ["gini", "entropy", "log_loss"],
                "max_depth": [None, 5, 10, 15, 20, 30],
                "min_samples_split": [2, 5, 10],
                "min_samples_leaf": [1, 2, 4],
                "max_features": ["sqrt", "log2", None],
                "splitter": ["best", "random"],
            },
        },

        "Logistic Regression": {
            "model": LogisticRegression(
                random_state=RANDOM_STATE,
                max_iter=10000,
                class_weight="balanced",
                solver="saga",
            ),
            "params": {
                "C": [0.01, 0.05, 0.1, 0.5, 1, 5, 10],
                "penalty": ["l1", "l2"],
            },
        },

        "AdaBoost": {
            "model": AdaBoostClassifier(
                random_state=RANDOM_STATE,
            ),
            "params": {
                "n_estimators": [50, 100, 200, 300],
                "learning_rate": [0.001, 0.01, 0.05, 0.1, 0.5, 1.0],
            },
        },

        "Gaussian NB": {
            "model": GaussianNB(),
            "params": {
                "var_smoothing": np.logspace(-12, -6, 20),
            },
        },
    }

    print("=" * 70)
    print(f"Total individual models prepared: {len(models_and_params)}")
    print("Bagging Decision Tree removed completely.")
    print("Soft Voting removed completely.")
    print("=" * 70)

    results = {}
    best_models = {}

    for name, config in models_and_params.items():
        print("\n" + "=" * 70)
        print(f"Training model: {name}")
        print("=" * 70)

        search = RandomizedSearchCV(
            estimator=config["model"],
            param_distributions=config["params"],
            n_iter=N_ITER,
            scoring="f1_macro",
            cv=cv,
            random_state=RANDOM_STATE,
            n_jobs=-1,
            verbose=1,
            error_score="raise",
            return_train_score=True,
        )

        try:
            search.fit(X_train, y_train)

            best_model = search.best_estimator_
            best_models[name] = best_model

            y_pred = best_model.predict(X_test)

            acc = accuracy_score(y_test, y_pred)
            prec = precision_score(y_test, y_pred, average="macro", zero_division=0)
            rec = recall_score(y_test, y_pred, average="macro", zero_division=0)
            f1 = f1_score(y_test, y_pred, average="macro", zero_division=0)

            results[name] = {
                "Accuracy": acc,
                "Precision": prec,
                "Recall": rec,
                "F1-Score": f1,
                "Best CV F1": search.best_score_,
                "Best Params": search.best_params_,
            }

            print("Best parameters:", search.best_params_)
            print(f"Best CV F1-Macro: {search.best_score_:.4f}")
            print(f"Test Accuracy:    {acc:.4f}")
            print(f"Test Precision:   {prec:.4f}")
            print(f"Test Recall:      {rec:.4f}")
            print(f"Test F1-Score:    {f1:.4f}")

        except Exception as e:
            print(f"Model failed: {name}")
            print("Error:", e)

    # ========================================================
    # Final Stacking LR Meta Ensemble
    # Uses only selected strong base models:
    # Extra Trees, XGBoost, LightGBM, Random Forest, CatBoost
    # ========================================================

    print("\n" + "=" * 70)
    print("BUILDING FINAL STACKING LR META ENSEMBLE")
    print("=" * 70)

    stacking_estimators = []

    for name in FINAL_STACKING_BASE_MODELS:
        if name not in best_models:
            raise RuntimeError(f"{name} was not trained successfully. Cannot build stacking model.")

        safe_name = name.lower().replace(" ", "_").replace("-", "_")
        stacking_estimators.append((safe_name, best_models[name]))

    stacking_lr_model = StackingClassifier(
        estimators=stacking_estimators,
        final_estimator=LogisticRegression(
            max_iter=10000,
            class_weight="balanced",
            random_state=RANDOM_STATE,
        ),
        cv=5,
        stack_method="predict_proba",
        n_jobs=-1,
    )

    stacking_lr_model.fit(X_train, y_train)

    y_pred_stack = stacking_lr_model.predict(X_test)

    stack_acc = accuracy_score(y_test, y_pred_stack)
    stack_prec = precision_score(y_test, y_pred_stack, average="macro", zero_division=0)
    stack_rec = recall_score(y_test, y_pred_stack, average="macro", zero_division=0)
    stack_f1 = f1_score(y_test, y_pred_stack, average="macro", zero_division=0)

    results[FINAL_MODEL_NAME] = {
        "Accuracy": stack_acc,
        "Precision": stack_prec,
        "Recall": stack_rec,
        "F1-Score": stack_f1,
        "Best CV F1": np.nan,
        "Best Params": "Extra Trees + XGBoost + LightGBM + Random Forest + CatBoost with Logistic Regression meta-classifier",
    }

    best_final_model = stacking_lr_model

    print("\nFinal Stacking LR Meta Ensemble:")
    print(f"Accuracy:  {stack_acc:.4f}")
    print(f"Precision: {stack_prec:.4f}")
    print(f"Recall:    {stack_rec:.4f}")
    print(f"F1-Score:  {stack_f1:.4f}")

    final_results = pd.DataFrame(results).T
    final_results = final_results.sort_values("F1-Score", ascending=False)

    print("\n" + "=" * 70)
    print("FINAL RESULTS COMPARISON")
    print("=" * 70)
    print(final_results[["Accuracy", "Precision", "Recall", "F1-Score", "Best CV F1"]].round(4))

    print("\n" + "=" * 70)
    print(f"CLASSIFICATION REPORT - FINAL MODEL: {FINAL_MODEL_NAME}")
    print("=" * 70)
    print(classification_report(y_test, y_pred_stack, target_names=TARGET_NAMES, zero_division=0))

    # ========================================================
    # Save models, results, graphs, explanations
    # ========================================================

    print("\n" + "=" * 70)
    print("SAVING MODELS, RESULTS, AND GRAPHS")
    print("=" * 70)

    with open(os.path.join(OUTPUT_DIR, "final_stacking_lr_model.pkl"), "wb") as f:
        pickle.dump(best_final_model, f)

    with open(os.path.join(OUTPUT_DIR, "final_all_models.pkl"), "wb") as f:
        pickle.dump(best_models, f)

    with open(os.path.join(OUTPUT_DIR, "final_scaler.pkl"), "wb") as f:
        pickle.dump(scaler, f)

    final_results.to_csv(os.path.join(OUTPUT_DIR, "final_model_results.csv"))

    json_safe_results = final_results.copy()

    if "Best Params" in json_safe_results.columns:
        json_safe_results["Best Params"] = json_safe_results["Best Params"].astype(str)

    with open(os.path.join(OUTPUT_DIR, "final_model_results.json"), "w", encoding="utf-8") as f:
        json.dump(make_json_safe(json_safe_results.to_dict()), f, indent=4, ensure_ascii=False)

    save_model_comparison(final_results)
    save_f1_score_comparison(final_results)
    save_confusion_matrix(y_test, y_pred_stack, FINAL_MODEL_NAME)

    learning_curve_info = save_learning_curve(
        best_final_model,
        X_train,
        y_train,
        FINAL_MODEL_NAME,
        cv,
    )

    feature_importance_saved = save_feature_importance(
        best_models["Extra Trees"],
        safe_feature_columns,
        safe_to_original,
        "Extra Trees",
    )

    shap_saved = save_shap_explanation(
        best_final_model,
        X_train,
        X_test,
        safe_feature_columns,
        safe_to_original,
        FINAL_MODEL_NAME,
    )

    lime_saved = save_lime_explanation(
        best_final_model,
        X_train,
        X_test,
        safe_feature_columns,
        safe_to_original,
        FINAL_MODEL_NAME,
    )

    metadata = {
        "metadata_version": 5,
        "final_model_name": FINAL_MODEL_NAME,
        "soft_voting_removed": True,
        "bagging_decision_tree_removed": True,
        "all_individual_models_trained_for_comparison": list(models_and_params.keys()),
        "final_stacking_base_models": FINAL_STACKING_BASE_MODELS,
        "meta_classifier": "Logistic Regression",
        "stack_method": "predict_proba",
        "pipeline": [
            "Ordinal encoding",
            "StandardScaler",
            "SMOTEN balancing",
            "80-20 stratified train-test split",
            "Individual model tuning and comparison",
            "Stacking LR Meta Ensemble",
            "SHAP and LIME explainability",
        ],
        "target_column": TARGET_COL,
        "target_names": TARGET_NAMES,
        "safe_feature_columns": safe_feature_columns,
        "original_feature_columns": original_feature_columns,
        "safe_to_original_feature_map": safe_to_original,
        "original_to_safe_feature_map": original_to_safe,
        "dataset_rows_original": int(df.shape[0]),
        "dataset_rows_after_cleaning": int(df_encoded.shape[0]),
        "features_used": int(X.shape[1]),
        "accuracy": float(stack_acc),
        "precision": float(stack_prec),
        "recall": float(stack_rec),
        "f1_score": float(stack_f1),
        "learning_curve": learning_curve_info,
        "feature_importance_saved": feature_importance_saved,
        "shap_saved": shap_saved,
        "lime_saved": lime_saved,
    }

    with open(os.path.join(OUTPUT_DIR, "final_model_metadata.json"), "w", encoding="utf-8") as f:
        json.dump(make_json_safe(metadata), f, indent=4, ensure_ascii=False)

    print("\nSaved files inside outputs folder:")
    print("- final_stacking_lr_model.pkl")
    print("- final_all_models.pkl")
    print("- final_scaler.pkl")
    print("- final_model_results.csv")
    print("- final_model_results.json")
    print("- final_model_metadata.json")
    print("- final_model_comparison.png")
    print("- final_f1_score_comparison.png")
    print("- final_stacking_lr_confusion_matrix.png")
    print("- final_stacking_lr_learning_curve.png")
    print("- final_feature_importance.png")
    print("- final_feature_importance.csv")
    print("- final_shap_feature_importance.png")
    print("- final_shap_feature_importance.csv")
    print("- final_lime_explanation.png")
    print("- final_lime_explanation.html")

    print("\n" + "=" * 80)
    print("FINAL SUMMARY REPORT")
    print("=" * 80)
    print("Soft Voting: Removed")
    print("Bagging Decision Tree: Removed")
    print("\nIndividual Models Trained for Comparison:")
    for model_name in models_and_params.keys():
        print("-", model_name)

    print("\nFinal Stacking Base Models:")
    for model_name in FINAL_STACKING_BASE_MODELS:
        print("-", model_name)

    print("\nFinal Decision Maker:")
    print("- Logistic Regression meta-classifier")

    print(f"\nFinal Model: {FINAL_MODEL_NAME}")
    print(f"Accuracy:  {stack_acc:.4f} ({stack_acc * 100:.2f}%)")
    print(f"Precision: {stack_prec:.4f}")
    print(f"Recall:    {stack_rec:.4f}")
    print(f"F1-Score:  {stack_f1:.4f}")
    print("=" * 80)


if __name__ == "__main__":
    main()