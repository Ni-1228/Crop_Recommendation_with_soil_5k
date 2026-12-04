
from pathlib import Path
from flask import Flask, jsonify, render_template, request
import joblib
import pandas as pd
import mysql.connector

app = Flask(__name__)

# -------------------------------
# DATABASE CONFIGURATION
# -------------------------------

DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "PASSWORD_HERE",
    "database": "terracrop"
}


def save_crop_reading(df_input, prediction, is_anomaly):
    connection = None
    cursor = None

    try:
        connection = mysql.connector.connect(**DB_CONFIG)
        cursor = connection.cursor()

        query = """
            INSERT INTO crop_readings
            (N, P, K, temperature, humidity, ph, rainfall,
             soil, predicted_crop, is_anomaly)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """

        row = df_input.iloc[0]

        values = (
            float(row["N"]),
            float(row["P"]),
            float(row["K"]),
            float(row["temperature"]),
            float(row["humidity"]),
            float(row["ph"]),
            float(row["rainfall"]),
            str(row["soil"]),
            str(prediction),
            bool(is_anomaly)
        )

        cursor.execute(query, values)
        connection.commit()

        print("Reading successfully saved to database!")
        return True

    except mysql.connector.Error as error:
        print("Database Error:", error)
        return False

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None and connection.is_connected():
            connection.close()


# -------------------------------
# MODEL CONFIGURATION
# -------------------------------

NUM_COLS = [
    "N", "P", "K", "temperature",
    "humidity", "ph", "rainfall"
]

CAT_COLS = ["soil"]

FEATURE_COLS = NUM_COLS + CAT_COLS

model = joblib.load("model.pkl")

# Load anomaly detector if available
anomaly_model = None

for anomaly_path in ("anomaly_model.pkl", "isolation_forest.pkl"):
    if Path(anomaly_path).exists():
        anomaly_model = joblib.load(anomaly_path)
        break


# -------------------------------
# INPUT PROCESSING
# -------------------------------

def build_input_df(payload: dict) -> pd.DataFrame:
    row = {}

    for col in NUM_COLS:
        row[col] = float(payload[col])

    for col in CAT_COLS:
        row[col] = str(payload[col]).strip()

    return pd.DataFrame([row])[FEATURE_COLS]


# -------------------------------
# ANOMALY DETECTION
# -------------------------------

def detect_anomaly(df_input: pd.DataFrame) -> tuple[bool, str | None]:

    detector = anomaly_model

    if detector is None and hasattr(model, "offset_"):
        detector = model

    if detector is not None:
        pred = detector.predict(df_input)[0]

        is_anomaly = bool(pred == -1)

        if is_anomaly:
            return True, (
                "This combination of soil type, nutrients, and climate values falls"
                " outside typical patterns seen during training. Treat this"
                " recommendation with extra care."
            )

        return False, None

    return False, None


# -------------------------------
# HOME ROUTE
# -------------------------------

@app.route("/", methods=["GET", "POST"])
def home():

    crop = None
    is_anomaly = False
    anomaly_message = None

    if request.method == "POST":

        df_input = build_input_df(request.form)

        crop = model.predict(df_input)[0]

        is_anomaly, anomaly_message = detect_anomaly(df_input)

        # Save prediction and input readings
        save_crop_reading(df_input, crop, is_anomaly)

    return render_template(
        "index.html",
        crop=crop,
        is_anomaly=is_anomaly,
        anomaly_message=anomaly_message,
    )


# -------------------------------
# PREDICTION API ROUTE
# -------------------------------

@app.route("/predict", methods=["POST"])
def predict():

    data = request.get_json()

    df_input = build_input_df(data)

    prediction = model.predict(df_input)[0]

    is_anomaly, anomaly_message = detect_anomaly(df_input)

    # Save prediction and input readings
    save_crop_reading(df_input, prediction, is_anomaly)

    return jsonify({
        "crop": prediction,
        "is_anomaly": is_anomaly,
        "anomaly_message": anomaly_message,
    })


# -------------------------------
# RUN FLASK APPLICATION
# -------------------------------

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True,
        use_reloader=False
    )
