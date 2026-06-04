import ollama
import time

# Simulated "Retrieved Context" from your future database
mock_context = """
Policy ID: HR-2026-04
Subject: Remote Work Equipment
Employees are entitled to a $500 stipend for home office setup. 
This includes monitors, ergonomic chairs, and keyboards. 
Requests must be submitted via the 'Pilot Portal' with digital receipts.
"""

mock_question = "How much can I spend on my home office and how do I claim it?"

print("--- STARTING LOCAL PILOT TEST ---")
print(f"Target Model: deepseek-r1:1.5b")
print(f"User Question: {mock_question}\n")

start_time = time.time()

try:
    # We use chat so the model understands the distinction between context and question
    client = ollama.Client(host='http://172.17.0.1:11434')
    response = client.chat(
        model='deepseek-r1:1.5b',
        messages=[
            {
                'role': 'system', 
                'content': 'You are a helpful policy assistant. Use the provided context to answer questions accurately.'
            },
            {
                'role': 'user', 
                'content': f"CONTEXT:\n{mock_context}\n\nQUESTION:\n{mock_question}"
            }
        ]
    )

    end_time = time.time()
    
    # DeepSeek-R1 will return a <think> block and then the answer
    full_output = response['message']['content']
    
    print("--- RAW MODEL OUTPUT ---")
    print(full_output)
    print("\n-------------------------")
    print(f"Total Response Time: {round(end_time - start_time, 2)} seconds")

except Exception as e:
    print(f"ERROR: {e}")
    print("Make sure you ran 'pip install ollama' and that the ollama service is running.")