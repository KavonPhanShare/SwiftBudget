from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from sentence_transformers import SentenceTransformer
import models

# This model is small (approx 80MB) and very fast on a Pi 5
# It turns text into 384-dimension vectors
model = SentenceTransformer('all-MiniLM-L6-v2')

def process_pdf(file_path: str, filename: str, db):
    # --- 1. THE DEDUPLICATION (Put this first!) ---
    # Delete any existing chunks with the same filename to prevent doubles
    db.query(models.DocumentChunk).filter(models.DocumentChunk.filename == filename).delete()
    db.commit() # Commit the delete so we start with a clean slate

    # --- 2. Load the PDF ---
    loader = PyPDFLoader(file_path)
    documents = loader.load()

    # --- 3. Shred the PDF ---
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)
    chunks = text_splitter.split_documents(documents)

    for chunk in chunks:
        # 4. Generate the vector
        embedding = model.encode(chunk.page_content).tolist()

        # 5. Save to Postgres
        new_chunk = models.DocumentChunk(
            filename=filename,
            content=chunk.page_content,
            embedding=embedding
        )
        db.add(new_chunk)
    
    db.commit() # Save the new chunks
    return len(chunks)