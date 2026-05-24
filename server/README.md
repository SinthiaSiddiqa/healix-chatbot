# Updated Health Condition Prediction Project

This project separates training and prediction.

## Files

- `train_model.py`  
  Use this only when `dataset.csv` changes. It trains/retrains models and saves updated model files.

- `app.py`  
  Use this for the backend/server. It only loads saved files and predicts. It does not train.

- `requirements.txt`  
  Python packages needed.

## Correct workflow

1. Put `dataset.csv` in the same folder as `train_model.py`.

2. Install packages:

```bash
pip install -r requirements.txt
```

3. Retrain after adding new data:

```bash
python train_model.py
```

4. Start backend server:

```bash
python app.py
```

5. Check server:

```text
http://127.0.0.1:5000/health
```

6. See required input JSON:

```text
http://127.0.0.1:5000/schema
```

## Important

New records in `dataset.csv` only affect predictions after you run:

```bash
python train_model.py
```

Then restart:

```bash
python app.py
```
