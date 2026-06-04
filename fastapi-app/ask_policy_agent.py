import os
from openai import OpenAI
from sqlalchemy.orm import Session
import models # Your existing models file

# 1. SambaNova Client (Offloads the heavy reasoning)
client = OpenAI(
    api_key=os.getenv("SAMBANOVA_API_KEY"),
    base_url="https://api.sambanova.ai/v1"
)

def get_context_from_db(query_text, db: Session):
    """
    This runs LOCALLY on your Pi. It turns the user's question into a 
    vector and finds the most relevant 3 chunks in your Postgres DB.
    """
    from document_utils import model # Re-use your Pi-friendly model
    
    query_embedding = model.encode(query_text).tolist()
    
    # Using pgvector similarity search (<-> operator for Euclidean distance)
    # This is much faster for a Pi than running a full LLM
    results = db.query(models.DocumentChunk).order_by(
        models.DocumentChunk.embedding.l2_distance(query_embedding)
    ).limit(7).all()
    
    return "\n".join([r.content for r in results])

def ask_policy_pilot(question, db: Session):
    # 1. Get local context (This happens on your Pi)
    context = get_context_from_db(question, db)
    
    if not context.strip():
        return "I couldn't find any relevant policy documents in the database to answer that."

    # 2. Get the answer (Offloaded to SambaNova)
    # Note: Use 'Meta-Llama-3.3-70B-Instruct' for the best reliability on SambaNova 
    # or 'DeepSeek-V3' if your account has the updated 2026 preview access.
    response = client.chat.completions.create(
        model="Meta-Llama-3.3-70B-Instruct", 
        messages=[
            {
                "role": "system", 
                "content": (
                    "You are a Construction Policy Expert. Answer the user's question "
                    "ONLY using the provided context. If the answer is not in the context, "
                    "politely explain that the documents don't cover that topic."
                    f"\n\nContext:\n{context}"
                )
            },
            {"role": "user", "content": question}
        ],
        temperature=0.1 # Low temperature keeps the AI focused on the facts
    )
    
    return response.choices[0].message.content