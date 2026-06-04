# analysis_utils.py
import pandas as pd
from sklearn.ensemble import IsolationForest

def detect_anomalies(data_list: list):
    """
    Takes a list of numbers (e.g., CPU usage or Prices) 
    and returns a list of booleans (True if anomaly)
    """
    # 1. Convert to DataFrame
    df = pd.DataFrame(data_list, columns=['value'])
    
    # 2. Initialize the Model
    # contamination=0.05 means we expect about 5% of data to be "weird"
    model = IsolationForest(contamination=0.05, random_state=42)
    
    # 3. Fit and Predict
    # Returns 1 for normal, -1 for anomaly
    preds = model.fit_predict(df[['value']])
    
    # 4. Convert to simple boolean list
    return [True if p == -1 else False for p in preds]


# analysis_utils.py
def detect_multivariate_anomalies(data_rows: list):
    """
    data_rows looks like: [[2020, 300000], [2021, 310000], [2022, 900000]]
    """
    # 1. Convert the list of lists into a DataFrame
    df = pd.DataFrame(data_rows)
    
    # 2. Fit the model on all columns provided
    model = IsolationForest(contamination=0.05, random_state=42)
    preds = model.fit_predict(df)
    
    return [True if p == -1 else False for p in preds]