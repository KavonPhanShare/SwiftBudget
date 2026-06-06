from fastapi import FastAPI, Depends, HTTPException, status, File, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import models, schemas, auth
from database import SessionLocal, engine
import os, json, platform, psutil, shutil, asyncio, random, uuid
from typing import List
from fastapi.staticfiles import StaticFiles
from database import get_db
from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy import func
from datetime import timedelta, datetime, timezone
from analysis_utils import detect_anomalies
from document_utils import process_pdf, model
from fastapi.responses import StreamingResponse
from openai import OpenAI


client = OpenAI(
    api_key=os.getenv("SAMBANOVA_API_KEY") or "placeholder",
    base_url="https://api.sambanova.ai/v1"
)

# Function to get Raspberry Pi Temperature
def get_pi_temp():
    try:
        # This reads the internal sensor on a Pi
        with open("/sys/class/thermal/thermal_zone0/temp", "r") as f:
            return float(f.read()) / 1000.0
    except:
        return 0.0
scheduler = BackgroundScheduler()
    
# The actual logging task
def log_system_metrics():
    db = SessionLocal()
    try:
        new_metric = models.SystemMetric(
            cpu_usage=psutil.cpu_percent(),
            memory_usage=psutil.virtual_memory().percent, # Changed from ram_usage to match your model
            temperature=get_pi_temp()
        )
        db.add(new_metric)
        db.commit()
    except Exception as e:
        print(f"Logging error: {e}")
        db.rollback()
    finally:
        db.close()

# The cleanup task (Keeps your DB from growing forever)
def cleanup_old_metrics():
    db = SessionLocal()
    try:
        # Delete data older than 7 days
        cutoff = datetime.now(timezone.utc) - timedelta(days=7)
        db.query(models.SystemMetric).filter(models.SystemMetric.timestamp < cutoff).delete()
        db.commit()
        print("🧹 Old system metrics purged.")
    except Exception as e:
        print(f"Cleanup error: {e}")
        db.rollback()
    finally:
        db.close()

models.Base.metadata.create_all(bind=engine)
# Create the directory if it doesn't exist inside the container
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)
# Create a specific sub-folder for PDFs
DOCS_DIR = os.path.join(UPLOAD_DIR, "documents")
os.makedirs(DOCS_DIR, exist_ok=True)

class ConnectionManager:
    def __init__(self):
        # Store all active websocket connections
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        # Send a message to EVERYONE connected
        for connection in self.active_connections:
            await connection.send_text(message)

manager = ConnectionManager()

class ChatManager:
    def __init__(self):
        # Dictionary mapping username -> WebSocket
        self.active_connections: dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, username: str):
        await websocket.accept()
        # If username exists, append a random ID to prevent collisions
        if username in self.active_connections:
            username = f"{username}_{random.randint(10, 99)}"
        self.active_connections[username] = websocket
        await self.broadcast_user_list()
        return username

    def disconnect(self, username: str):
        if username in self.active_connections:
            del self.active_connections[username]
        # We can't 'await' in a normal def, so we'll handle the broadcast in the endpoint

    async def broadcast_user_list(self):
        user_list = list(self.active_connections.keys())
        payload = json.dumps({
            "type": "USER_LIST",
            "users": user_list
        })
        for connection in self.active_connections.values():
            await connection.send_text(payload)

    async def broadcast_message(self, message_dict: dict):
        payload = json.dumps(message_dict)
        for connection in self.active_connections.values():
            await connection.send_text(payload)
chat_manager = ChatManager()

# Create the FastAPI app
app = FastAPI(title="Kavon's Homelab API",
    # This tells Swagger to look for the "openapi.json" file inside the /api folder
    openapi_url="/api/openapi.json",
    docs_url="/api/docs",
    redoc_url="/api/redoc")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For dev, we allow everything. We'll restrict this later.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount the folder so people can actually SEE the images in a browser
app.mount("/api/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# This tells FastAPI where to look for the token
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/token")

@app.get("/api")
def read_root():
    return {"message": "Welcome to your Portfolio API"}

@app.post("/api/projects/", response_model=schemas.ProjectResponse)
async def create_project(
    project: schemas.ProjectCreate, 
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme)
):
    # This automatically maps project_url from the schema to the DB model
    db_project = models.Project(**project.model_dump())
    db.add(db_project)
    db.commit()
    db.refresh(db_project)
    
    # BROADCAST UPDATE:
    # Including the project_url in the broadcast allows your frontend to 
    # show a "Click here to see it" notification immediately.
    await manager.broadcast(json.dumps({
        "type": "PROJECT_CREATED",
        "message": f"🚀 New Project Deployment: '{db_project.title}' is now live on the Pi!",
        "project_url": db_project.project_url, # Pass the new link along
        "id": db_project.id
    }))
    
    return db_project

@app.get("/api/projects/")
def get_projects(db: Session = Depends(get_db)):
    return db.query(models.Project).all()

@app.post("/api/projects/{project_id}/upload-image")
def upload_project_image(
    project_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    token: str = Depends(auth.oauth2_scheme)
):
    # 1. Find the project
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")

    # 2. Save the file
    file_path = f"{UPLOAD_DIR}/{project_id}_{file.filename}"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 3. Update the database with the URL
    # Before: db_project.image_url = f"/uploads/..."
    db_project.image_url = f"/api/uploads/{project_id}_{file.filename}"
    db.commit()

    return {"filename": file.filename, "url": db_project.image_url}

# --- THE LOGIN ROUTE ---
@app.post("/api/token")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = auth.authenticate_user(db, form_data.username, form_data.password)
    if not user or not user.is_approved:
        raise HTTPException(status_code=401, detail="Unauthorized or Pending Approval")

    access_token = auth.create_access_token(data={"sub": user.username})
    
    # Return the role so the frontend can react to it
    return {
        "access_token": access_token, 
        "token_type": "bearer",
        "role": user.role 
    }

# --- UPDATE A PROJECT ---
@app.put("/api/projects/{project_id}", response_model=schemas.ProjectResponse)
def update_project(
    project_id: int, 
    project_update: schemas.ProjectCreate, 
    db: Session = Depends(get_db),
    token: str = Depends(auth.oauth2_scheme)
):
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Update fields
    for key, value in project_update.model_dump().items():
        setattr(db_project, key, value)
    
    db.commit()
    db.refresh(db_project)
    return db_project

# --- DELETE A PROJECT ---
@app.delete("/api/projects/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: int, 
    db: Session = Depends(get_db),
    token: str = Depends(auth.oauth2_scheme)
):
    # 1. Find the project in the database
    db_project = db.query(models.Project).filter(models.Project.id == project_id).first()
    
    if not db_project:
        raise HTTPException(status_code=404, detail="Project not found")

    # 2. Delete the physical image file if it exists
    if db_project.image_url:
        # We need to point to the actual folder on the Pi
        # If image_url is "/api/uploads/1_img.jpg", we strip "/api/" to get "uploads/1_img.jpg"
        file_path = db_project.image_url.replace("/api/", "") 
        if os.path.exists(file_path):
            os.remove(file_path)

    # 3. Delete the record from the database
    db_project = db.query(models.Project).filter(models.Project.id == project_id).delete()
    db.commit()
    # ... after db.commit() ...
    # Inside your delete_project function
    await manager.broadcast(json.dumps({
        "type": "PROJECT_DELETED",
        "message": f"🗑️ Project ID {project_id} was decommissioned.",
    }))
    
    return None

@app.get("/api/system-status")
def get_system_status():
    return {
        "cpu_usage": psutil.cpu_percent(interval=1),
        "ram_usage": psutil.virtual_memory().percent,
        "disk_usage": psutil.disk_usage('/').percent,
        "temp": "N/A", # Pi temperature requires specific Linux commands
        "os": platform.system()
    }
    
#-------------------------------Websocket Endpoint-------------------------------#
# Use the exact path the log showed: /api/ws/events
@app.websocket("/api/ws/events")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    print("Websocket client connected!") # Add this for debugging
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

async def broadcast_system_stats():
    while True:
        cpu = psutil.cpu_percent()
        ram = psutil.virtual_memory().percent
        payload = {
            "type": "SYSTEM_STATS",
            "message": f"Server Pulse: CPU {cpu}% | RAM {ram}%",
            "cpu": cpu,
            "ram": ram
        }
        await manager.broadcast(json.dumps(payload))
        await asyncio.sleep(10) # Send every 10 seconds
        
@app.post("/api/guestbook")
async def sign_guestbook(
    message: str, 
    name: str | None = None, # Make name optional
    db: Session = Depends(get_db)
):
    # If name is empty or just whitespace, generate a random one
    display_name = name.strip() if name and name.strip() else f"Guest_{random.randint(1000, 9999)}"
    
    new_entry = models.Guestbook(name=display_name, message=message)
    db.add(new_entry)
    db.commit()
    db.refresh(new_entry)
    
    # Broadcast to everyone!
    await manager.broadcast(json.dumps({
        "type": "NEW_GUESTBOOK_MESSAGE",
        "payload": {
            "id": new_entry.id,
            "name": new_entry.name,
            "message": new_entry.message,
            "created_at": new_entry.created_at.isoformat()
        }
    }))
    
    return new_entry

# --- ADD THIS IF MISSING ---
@app.get("/api/guestbook")
def get_guestbook(db: Session = Depends(get_db)):
    # .all() always returns a list [], which fixes the .map() error
    return db.query(models.Guestbook).order_by(models.Guestbook.created_at.desc()).all()

@app.delete("/api/guestbook/clear-all")
async def clear_guestbook(db: Session = Depends(get_db)):
    try:
        # Direct SQL 'DELETE' is fast and avoids Pydantic overhead
        db.query(models.Guestbook).delete()
        db.commit()

        await manager.broadcast(json.dumps({
            "type": "GUESTBOOK_CLEARED",
            "message": "🧹 Guestbook has been wiped clean by Admin."
        }))

        return {"message": "Success"}
    except Exception as e:
        db.rollback()
        return {"error": str(e)}

@app.delete("/api/guestbook/{entry_id}")
def delete_guestbook_entry(entry_id: int, db: Session = Depends(get_db), token: str = Depends(auth.oauth2_scheme)):
    db.query(models.Guestbook).filter(models.Guestbook.id == entry_id).delete()
    db.commit()
    return {"status": "deleted"}
    
    
@app.get("/api/analytics/system-summary")
def get_system_summary(db: Session = Depends(get_db)):
    last_24h = datetime.now(timezone.utc) - timedelta(hours=24)
    
    metrics = db.query(
        func.avg(models.SystemMetric.cpu_usage).label("avg_cpu"),
        func.max(models.SystemMetric.cpu_usage).label("peak_cpu"),
        func.avg(models.SystemMetric.temperature).label("avg_temp")
    ).filter(models.SystemMetric.timestamp >= last_24h).first()

    return {
        "avg_cpu": round(metrics.avg_cpu or 0, 2),
        "peak_cpu": round(metrics.peak_cpu or 0, 2),
        "avg_temp": round(metrics.avg_temp or 0, 2),
        "period": "Last 24 Hours"
    }
    
@app.get("/api/analytics/system-history")
def get_system_history(db: Session = Depends(get_db), limit: int = 60):
    # Fetch the last 60 data points (approx 1 hour of data)
    metrics = db.query(models.SystemMetric)\
                .order_by(models.SystemMetric.timestamp.desc())\
                .limit(limit)\
                .all()
    
    # We reverse them so the chart reads left-to-right (oldest to newest)
    return metrics[::-1]
    
@app.on_event("startup")
async def startup_event():
    # Run dynamic column migration
    from sqlalchemy import text
    db = SessionLocal()
    try:
        db.execute(text("ALTER TABLE credit_cards ADD COLUMN IF NOT EXISTS card_type VARCHAR(20) DEFAULT 'card'"))
        db.execute(text("ALTER TABLE transactions ADD COLUMN IF NOT EXISTS card_id UUID REFERENCES credit_cards(id)"))
        db.commit()
        print("✅ Database columns migrated successfully.")
    except Exception as e:
        print(f"❌ Database migration error: {e}")
        db.rollback()
    finally:
        db.close()

    # 1. Start the System Stats broadcast (WebSockets)
    asyncio.create_task(broadcast_system_stats())
    
    # 2. Start the Background Scheduler for Database Logging
    if not scheduler.running:
        # Log metrics every 1 minute
        scheduler.add_job(log_system_metrics, 'interval', minutes=1)
        # Run cleanup once every day at midnight
        scheduler.add_job(cleanup_old_metrics, 'cron', hour=0, minute=0)
        scheduler.start()
        
@app.post("/api/utils/analyze-anomalies")
async def analyze_data(payload: List[float]):
    if len(payload) < 10:
        raise HTTPException(status_code=400, detail="Need at least 10 data points for AI analysis.")
    
    results = detect_anomalies(payload)
    
    # Combine data with its status
    analysis = []
    for val, is_anomaly in zip(payload, results):
        analysis.append({"value": val, "is_anomaly": is_anomaly})
        
    return {
        "summary": {
            "total_points": len(payload),
            "anomalies_found": sum(results)
        },
        "data": analysis
    }
    
# --- Updated WebSocket Endpoint ---
@app.websocket("/api/ws/chat/{username}")
async def chat_websocket_endpoint(websocket: WebSocket, username: str):
    # Connect and get the finalized username
    final_username = await chat_manager.connect(websocket, username)
    
    await chat_manager.broadcast_message({
        "user": "System",
        "text": f"📡 {final_username} joined the feed.",
        "type": "system"
    })
    
    try:
        while True:
            data = await websocket.receive_text()
            await chat_manager.broadcast_message({
                "user": final_username,
                "text": data,
                "type": "message"
            })
    except WebSocketDisconnect:
        chat_manager.disconnect(final_username)
        # Broadcast the updated list after someone leaves
        await chat_manager.broadcast_user_list()
        await chat_manager.broadcast_message({
            "user": "System",
            "text": f"{final_username} left the feed.",
            "type": "system"
        })

@app.post("/api/docs/upload")
async def upload_document(
    file: UploadFile = File(...), 
    db: Session = Depends(get_db),
    #token: str = Depends(auth.oauth2_scheme)
):
    # 1. Validation: Only allow PDFs
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    # 2. Save the Physical File (Reusing your logic)
    # We add a timestamp to the filename to prevent overwriting
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    safe_filename = f"{timestamp}_{file.filename}"
    file_path = os.path.join(DOCS_DIR, safe_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 3. Process & Shred (The AI Part)
    try:
        # We pass the path to our AI utility to read and save to Postgres
        num_chunks = process_pdf(file_path, file.filename, db)
        
        return {
            "filename": file.filename,
            "chunks_created": num_chunks,
            "status": "Ready for Querying"
        }
    except Exception as e:
        # If the AI part fails, we should remove the file
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"AI Processing failed: {str(e)}")
    
@app.get("/api/docs/query")
async def query_document(
    question: str, 
    db: Session = Depends(get_db)
):
    # 1. Turn the user's question into a Vector
    # We use the same 'all-MiniLM-L6-v2' model to ensure the "math" matches
    question_embedding = model.encode(question).tolist()

    # 2. Search Postgres for the 3 most relevant chunks
    # We use l2_distance (Euclidean distance). Smaller distance = more similar meaning.
    relevant_chunks = db.query(models.DocumentChunk).order_by(
        models.DocumentChunk.embedding.l2_distance(question_embedding)
    ).limit(3).all()

    if not relevant_chunks:
        return {"answer": "I couldn't find any relevant information in the uploaded documents."}

    # 3. Combine the results into a single context block
    context_text = "\n\n".join([f"Source: {c.filename}\nContent: {c.content}" for c in relevant_chunks])

    return {
        "question": question,
        "context": context_text,
        "sources": list(set([c.filename for c in relevant_chunks]))
    }


@app.get("/api/docs/chat")
async def chat_with_docs(question: str, db: Session = Depends(get_db)):
    # 1. LOCAL VECTOR SEARCH (Stays on the Pi)
    question_embedding = model.encode(question).tolist()
    
    # We query the 'db' service defined in your docker-compose
    relevant_chunks = db.query(models.DocumentChunk).order_by(
        models.DocumentChunk.embedding.l2_distance(question_embedding)
    ).limit(7).all()

    context = "\n".join([c.content for c in relevant_chunks])

    # 2. STREAMING FROM SAMBANOVA (Offloads the CPU)
    def event_generator():
        # Using DeepSeek-V3 for the reasoning
        stream = client.chat.completions.create(
            model='Meta-Llama-3.3-70B-Instruct',
            messages=[
                {"role": "system", "content": (
                    "You are a Construction Policy Assistant. Answer the user's question ONLY using the provided context. "
                    "If the answer is not in the context, say 'I do not have enough information in the uploaded documents.' "
                    f"\n\nContext:\n{context}"
                )},
                {"role": "user", "content": question}
            ],
            stream=True,
        )
        for chunk in stream:
            if chunk.choices[0].delta.content:
                yield chunk.choices[0].delta.content

    return StreamingResponse(event_generator(), media_type="text/plain")

# --- INVENTORY / BARCODE ENDPOINTS ---
@app.post("/api/items", status_code=status.HTTP_201_CREATED)
async def add_inventory_item(
    item: schemas.InventoryCreate, 
    db: Session = Depends(get_db)
):
    # 1. Sanitization Logic
    def sanitize(text: str | None) -> str:
        if not text:
            return ""
        return text.strip().upper().replace("'", "").replace(",", "")

    # Specific sanitization for size: removes ALL spaces
    def sanitize_size(text: str | None) -> str:
        if not text:
            return ""
        # .replace(" ", "") removes internal spaces (e.g., "500 ML" -> "500ML")
        return text.strip().upper().replace(" ", "").replace("'", "").replace(",", "")

    clean_name = sanitize(item.product_name)
    clean_brand = sanitize(item.brand_name)
    clean_size = sanitize_size(item.product_size) 
    clean_barcode = item.barcode_digits.strip()

    # 2. Check for existing barcode
    existing_product = db.query(models.InventoryProduct).filter(
        models.InventoryProduct.barcode_digits == clean_barcode
    ).first()

    if existing_product:
        return existing_product

    # 3. Create the Database Record
    new_product = models.InventoryProduct(
        product_name=clean_name,
        brand_name=clean_brand,
        product_size=clean_size if clean_size else None, # Only insert if it exists
        barcode_digits=clean_barcode
    )

    try:
        db.add(new_product)
        db.commit()
        db.refresh(new_product)
        return new_product

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/items", response_model=List[schemas.InventoryProductResponse])
def get_inventory(db: Session = Depends(get_db)):
    # Fetch all items from the 'inventory' schema
    return db.query(models.InventoryProduct).order_by(models.InventoryProduct.created_at.desc()).all()

# --- ADMIN: REJECT/DELETE USER ---
@app.delete("/api/admin/users/{user_id}")
def delete_user(
    user_id: int, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    # Only you can delete users
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Unauthorized")

    user_to_delete = db.query(models.User).filter(models.User.id == user_id).first()
    if not user_to_delete:
        raise HTTPException(status_code=404, detail="User not found")

    db.delete(user_to_delete)
    db.commit()
    return {"status": "success", "message": "User request removed from database."}

# --- ADMIN: LIST PENDING USERS ---
@app.get("/api/admin/users/pending")
def get_pending_users(
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    # 1. Security Check: Only you (the admin) can see this list
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # 2. Database Query: Find everyone where is_approved is specifically False
    pending_list = db.query(models.User).filter(models.User.is_approved == False).all()
    
    return pending_list

# --- ADMIN: APPROVE USER ---
@app.post("/api/admin/users/{user_id}/approve")
def approve_user(
    user_id: int, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    # Security: Only an Admin can grant access
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Unauthorized")

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.is_approved = True
    db.commit()
    return {"status": "success", "message": f"User {user.username} is now approved."}

#budget application
@app.post("/api/register")
def register_user(user_in: schemas.UserCreate, db: Session = Depends(get_db)):
    # 1. Check if email exists
    existing = db.query(models.User).filter(models.User.email == user_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    # 2. Create ONLY the User (No budget config yet!)
    hashed_pw = auth.get_password_hash(user_in.password)
    new_user = models.User(
        username=user_in.username, 
        email=user_in.email,
        hashed_password=hashed_pw,
        is_approved=False, # Standardized gatekeeper
        role="user"
    )
    db.add(new_user)
    db.commit()
    
    # 3. Honest Response
    return {
        "status": "pending",
        "msg": "Access request submitted. You will be able to set up your profile once approved."
    }
    
def get_current_cycle_info():
    now = datetime.now(timezone.utc)
    if now.day < 25:
        start_month = now.month - 1 if now.month > 1 else 12
        year = now.year if now.month > 1 else now.year - 1
    else:
        start_month = now.month
        year = now.year
    
    cycle_str = f"{year}-{start_month:02d}"
    
    # Calculate days until next 25th
    if now.day >= 25:
        # Next payday is 25th of next month
        next_month = now.month + 1 if now.month < 12 else 1
        next_year = now.year if now.month < 12 else now.year + 1
        next_payday = datetime(next_year, next_month, 25, tzinfo=timezone.utc)
    else:
        next_payday = datetime(now.year, now.month, 25, tzinfo=timezone.utc)
        
    days_left = (next_payday - now).days
    return cycle_str, days_left

@app.post("/api/budget/onboard")
def onboard_user(
    config_in: schemas.BudgetOnboard, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    # 1. Save Global Config
    config = models.BudgetConfig(
        user_id=current_user.id,
        monthly_income=config_in.monthly_income,
        sprint_target_payment=config_in.sprint_target_payment,
        pay_day_of_month=22
    )
    db.add(config)
    
    # 2. Add Credit Cards / Loans
    if config_in.initial_cards:
        for card in config_in.initial_cards:
            new_card = models.CreditCard(
                user_id=current_user.id,
                name=card.name,
                total_limit=card.total_limit,
                current_balance=card.current_balance,
                card_type=card.card_type
            )
            db.add(new_card)
    elif config_in.card_name:
        new_card = models.CreditCard(
            user_id=current_user.id,
            name=config_in.card_name,
            total_limit=config_in.card_limit or 0.0,
            current_balance=config_in.card_balance or 0.0,
            card_type="card"
        )
        db.add(new_card)

    # 3. Initialize the first Cycle
    cycle_str, _ = get_current_cycle_info()
    cycle = models.BudgetCycle(user_id=current_user.id, cycle_period=cycle_str)
    db.add(cycle)
    db.commit()
    db.refresh(cycle)

    # 4. Save the CUSTOM bills (Using dot notation for Pydantic objects)
    for bill in config_in.initial_bills:
        db.add(models.MonthlyBill(
            cycle_id=cycle.id, 
            user_id=current_user.id, 
            name=bill.name, 
            estimated_amount=bill.amount
        ))
    
    db.commit()
    return {"status": "Onboarding complete"}

@app.get("/api/budget/status", response_model=schemas.BudgetStatusResponse)
def get_budget_status(
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    cycle_str, days_left = get_current_cycle_info()
    
    config = db.query(models.BudgetConfig).filter(models.BudgetConfig.user_id == current_user.id).first()
    if not config:
        config = models.BudgetConfig(
            user_id=current_user.id,
            monthly_income=0.0,
            sprint_target_payment=0.0,
            pay_day_of_month=25
        )
        db.add(config)
        db.commit()
        db.refresh(config)

    # 1. Handle Cycle Auto-Init
    cycle = db.query(models.BudgetCycle).filter(
        models.BudgetCycle.user_id == current_user.id,
        models.BudgetCycle.cycle_period == cycle_str
    ).first()
    
    if not cycle:
        # Calculate rollover from the previous cycle
        previous_cycle = db.query(models.BudgetCycle).filter(
            models.BudgetCycle.user_id == current_user.id
        ).order_by(models.BudgetCycle.created_at.desc()).first()
        
        rollover = 0.0
        if previous_cycle:
            prev_bills = db.query(models.MonthlyBill).filter(models.MonthlyBill.cycle_id == previous_cycle.id).all()
            prev_bill_impact = sum((b.actual_amount if b.is_paid else b.estimated_amount) for b in prev_bills)
            
            prev_pocket_spent = db.query(func.sum(models.Transaction.amount)).filter(
                models.Transaction.cycle_id == previous_cycle.id,
                models.Transaction.tx_type == 'pocket_spend'
            ).scalar() or 0.0
            
            if config:
                prev_pocket_money_pool = (config.monthly_income + previous_cycle.rollover_amount) - prev_bill_impact - config.sprint_target_payment
                rollover = max(prev_pocket_money_pool - prev_pocket_spent, 0.0)

        # Create new cycle with rollover
        cycle = models.BudgetCycle(user_id=current_user.id, cycle_period=cycle_str, rollover_amount=rollover)
        db.add(cycle)
        db.commit()
        db.refresh(cycle)
        
        # 2. SEED BILLS FROM PREVIOUS CYCLE (Multi-tenant approach)
        # Look for the most recent bills this specific user has used
        last_bill_set = db.query(models.MonthlyBill)\
            .filter(models.MonthlyBill.user_id == current_user.id)\
            .order_by(models.MonthlyBill.id.desc())\
            .limit(20).all()

        if last_bill_set:
            # Get unique names to avoid duplicates if multiple cycles exist
            seen_names = set()
            for b in last_bill_set:
                if b.name not in seen_names:
                    db.add(models.MonthlyBill(
                        cycle_id=cycle.id, 
                        user_id=current_user.id, 
                        name=b.name, 
                        estimated_amount=b.estimated_amount
                    ))
                    seen_names.add(b.name)
            db.commit()

    # 3. Aggregations (Same as before but with weekly_limit)
    total_debt = db.query(func.sum(models.CreditCard.current_balance)).filter(
        models.CreditCard.user_id == current_user.id
    ).scalar() or 0.0

    pocket_spent = db.query(func.sum(models.Transaction.amount)).filter(
        models.Transaction.cycle_id == cycle.id,
        models.Transaction.tx_type == 'pocket_spend'
    ).scalar() or 0.0

    total_paid_this_month = db.query(func.sum(models.Transaction.amount)).filter(
        models.Transaction.cycle_id == cycle.id,
        models.Transaction.tx_type == 'debt_payment'
    ).scalar() or 0.0

    bills = db.query(models.MonthlyBill).filter(models.MonthlyBill.cycle_id == cycle.id).all()
    bill_impact = sum((b.actual_amount if b.is_paid else b.estimated_amount) for b in bills)
    
    pocket_money_pool = (config.monthly_income + cycle.rollover_amount) - bill_impact - config.sprint_target_payment
    remaining_pocket = pocket_money_pool - pocket_spent
    
    weeks_left = max(days_left / 7.0, 0.1)
    # Calculate how much has been paid toward the debt this cycle
    total_paid_debt = db.query(func.sum(models.Transaction.amount)).filter(
        models.Transaction.cycle_id == cycle.id,
        models.Transaction.tx_type == 'debt_payment'
    ).scalar() or 0.0

    # Calculate progress percentage (Capped at 100)
    goal = config.sprint_target_payment
    progress_percent = min((total_paid_debt / goal) * 100, 100) if goal > 0 else 0

    return {
        "cycle": cycle_str,
        "total_debt": total_debt,
        "progress_percent": progress_percent,
        "pocket_money_remaining": remaining_pocket,
        "weekly_allowance": round(remaining_pocket / weeks_left, 2),
        "daily_allowance": round(remaining_pocket / (days_left or 1), 2),
        "days_until_payday": days_left,
        "bills": bills,
        "total_paid_this_month": total_paid_this_month,
        "monthly_income": config.monthly_income,
        "sprint_target_payment": config.sprint_target_payment
    }
    
# --- LOG SPENDING (Reduces War Chest) ---
@app.post("/api/budget/spend")
def log_spending(
    tx_in: schemas.TransactionCreate, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    cycle_str, _ = get_current_cycle_info()
    cycle = db.query(models.BudgetCycle).filter(
        models.BudgetCycle.user_id == current_user.id,
        models.BudgetCycle.cycle_period == cycle_str
    ).first()

    # Create the transaction
    new_tx = models.Transaction(
        user_id=current_user.id,
        cycle_id=cycle.id,
        amount=tx_in.amount,
        description=tx_in.description,
        tx_type="pocket_spend" # This maps to your 'pocket_spent' aggregation
    )
    db.add(new_tx)
    db.commit()
    return {"status": "success"}

# --- LOG DEBT PAYMENT (Reduces Debt & Moves Progress Bar) ---
@app.post("/api/budget/pay")
def log_payment(
    tx_in: schemas.PaymentCreate, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    # 1. Get the current cycle
    cycle_str, _ = get_current_cycle_info()
    cycle = db.query(models.BudgetCycle).filter(
        models.BudgetCycle.user_id == current_user.id,
        models.BudgetCycle.cycle_period == cycle_str
    ).first()

    # 2. Get the User's Credit Card / Loan specifically
    card = db.query(models.CreditCard).filter(
        models.CreditCard.id == tx_in.card_id, 
        models.CreditCard.user_id == current_user.id
    ).first()
    if not card:
        raise HTTPException(status_code=404, detail="Credit card or loan not found")

    # 3. RECORD THE TRANSACTION
    new_tx = models.Transaction(
        user_id=current_user.id,
        cycle_id=cycle.id,
        amount=tx_in.amount,
        description=tx_in.note or f"Paid toward {card.name}",
        tx_type="debt_payment",
        card_id=card.id
    )
    db.add(new_tx)

    # 4. REDUCE THE DEBT
    card.current_balance -= tx_in.amount

    db.commit()
    db.refresh(card)
    
    return {"status": "success", "new_balance": card.current_balance}

# 1. Update Global Config
@app.patch("/api/budget/config")
def update_config(
    config_in: schemas.BudgetConfigUpdate, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    # 1. Fetch the user's specific configuration
    config = db.query(models.BudgetConfig).filter(
        models.BudgetConfig.user_id == current_user.id
    ).first()

    # 2. Safety check: If they somehow don't have a config, don't let it crash
    if not config:
        raise HTTPException(status_code=404, detail="Budget configuration not found.")

    # 3. Use model_dump(exclude_unset=True) 
    # This ensures that if you ONLY send "monthly_income", 
    # you don't accidentally overwrite "sprint_target_payment" with None.
    update_data = config_in.model_dump(exclude_unset=True)
    
    for key, value in update_data.items():
        setattr(config, key, value)

    db.commit()
    db.refresh(config) # Good practice to refresh the object from the DB
    
    return {"status": "Config updated successfully", "data": config}

# 2. Add a new recurring bill to the current cycle
@app.post("/api/budget/bills")
def add_bill(bill_in: schemas.BillCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    cycle_str, _ = get_current_cycle_info()
    cycle = db.query(models.BudgetCycle).filter(models.BudgetCycle.user_id == current_user.id, models.BudgetCycle.cycle_period == cycle_str).first()
    
    new_bill = models.MonthlyBill(
        user_id=current_user.id,
        cycle_id=cycle.id,
        name=bill_in.name,
        estimated_amount=bill_in.estimated_amount
    )
    db.add(new_bill)
    db.commit()
    return new_bill

# 3. Delete a bill
@app.delete("/api/budget/bills/{bill_id}")
def delete_bill(bill_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    bill = db.query(models.MonthlyBill).filter(models.MonthlyBill.id == bill_id, models.MonthlyBill.user_id == current_user.id).first()
    if not bill: raise HTTPException(status_code=404)
    db.delete(bill)
    db.commit()
    return {"status": "Bill removed"}

@app.patch("/api/budget/bills/{bill_id}/pay")
def finalize_bill(
    bill_id: int, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    bill = db.query(models.MonthlyBill).filter(
        models.MonthlyBill.id == bill_id, 
        models.MonthlyBill.user_id == current_user.id
    ).first()

    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")

    # Only auto-fill if NO payments have been made AND they hit finalize.
    # If they've made a payment (like $1,000), we keep that $1,000 as the final amount.
    if bill.actual_amount == 0:
         bill.actual_amount = bill.estimated_amount

    bill.is_paid = True # This locks in the current actual_amount
    
    db.commit()
    return {"status": "verified paid", "final_amount": bill.actual_amount}

@app.delete("/api/budget/reset-account")
def reset_budget_data(
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    try:
        # Delete data in order of dependency
        db.query(models.Transaction).filter(models.Transaction.user_id == current_user.id).delete()
        db.query(models.MonthlyBill).filter(models.MonthlyBill.user_id == current_user.id).delete()
        db.query(models.BudgetCycle).filter(models.BudgetCycle.user_id == current_user.id).delete()
        db.query(models.CreditCard).filter(models.CreditCard.user_id == current_user.id).delete()
        db.query(models.BudgetConfig).filter(models.BudgetConfig.user_id == current_user.id).delete()
        
        db.commit()
        return {"status": "Success", "message": "All budget data has been wiped."}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail="Failed to reset data.")
    
# --- GET HISTORY ---
@app.get("/api/budget/history")
def get_transaction_history(
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    cycle_str, _ = get_current_cycle_info()
    
    # 1. Fetch Standard Transactions (Pocket/Debt)
    tx_history = db.query(models.Transaction).join(models.BudgetCycle).filter(
        models.Transaction.user_id == current_user.id,
        models.BudgetCycle.cycle_period == cycle_str
    ).all()

    # 2. Fetch Bill Payments (Incremental Bills)
    bill_history = db.query(models.BillPayment).join(models.MonthlyBill).join(models.BudgetCycle).filter(
        models.MonthlyBill.user_id == current_user.id,
        models.BudgetCycle.cycle_period == cycle_str
    ).all()

    # 3. Merge and Sort by Date
    unified_history = []
    
    for tx in tx_history:
        unified_history.append({
            "id": tx.id,
            "amount": tx.amount,
            "description": tx.description,
            "tx_type": tx.tx_type,
            "created_at": tx.created_at,
            "is_bill": False
        })
        
    for bp in bill_history:
        unified_history.append({
            "id": bp.id,
            "amount": bp.amount,
            "description": f"Payment: {bp.bill.name}", # e.g. Payment: Gas
            "tx_type": "bill_payment",
            "created_at": bp.paid_at,
            "is_bill": True
        })

    # Sort descending (newest first)
    unified_history.sort(key=lambda x: x["created_at"], reverse=True)
    
    return unified_history

# --- ROLLBACK TRANSACTION ---
@app.delete("/api/budget/transactions/{tx_id}")
def rollback_transaction(
    tx_id: int, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    tx = db.query(models.Transaction).filter(
        models.Transaction.id == tx_id, 
        models.Transaction.user_id == current_user.id
    ).first()

    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    # If it was a debt payment, we have to REVERSE the balance change
    if tx.tx_type == "debt_payment":
        if tx.card_id:
            card = db.query(models.CreditCard).filter(models.CreditCard.id == tx.card_id).first()
            if card:
                card.current_balance += tx.amount # Add the debt back
        else:
            # Fallback to first card if card_id is null
            card = db.query(models.CreditCard).filter(models.CreditCard.user_id == current_user.id).first()
            if card:
                card.current_balance += tx.amount

    db.delete(tx)
    db.commit()
    return {"status": "success", "message": "Transaction reversed"}

@app.post("/api/budget/bills/{bill_id}/payment")
def add_incremental_payment(
    bill_id: int, 
    payment_in: schemas.BillPaymentCreate, # <--- Correct Schema
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    bill = db.query(models.MonthlyBill).filter(
        models.MonthlyBill.id == bill_id, 
        models.MonthlyBill.user_id == current_user.id
    ).first()
    
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")

    # Increment and record history
    bill.actual_amount += payment_in.amount
    
    new_history = models.BillPayment(
        bill_id=bill.id,
        amount=payment_in.amount,
        # note is now available because we used BillPaymentCreate
        note=payment_in.note 
    )
    db.add(new_history)
    db.commit()
    return {"status": "success", "total_paid": bill.actual_amount}

# 2. RESET BILL (Delete all payments)
@app.delete("/api/budget/bills/{bill_id}/reset")
def reset_bill_payments(bill_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    bill = db.query(models.MonthlyBill).filter(models.MonthlyBill.id == bill_id).first()
    if not bill: raise HTTPException(status_code=404)

    # Clear history and reset total
    db.query(models.BillPayment).filter(models.BillPayment.bill_id == bill_id).delete()
    bill.actual_amount = 0.0
    bill.is_paid = False
    
    db.commit()
    return {"status": "reset complete"}

@app.get("/api/budget/reports/all")
def get_all_reports(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # Fetch all cycles for this user, newest first
    cycles = db.query(models.BudgetCycle).filter(
        models.BudgetCycle.user_id == current_user.id
    ).order_by(models.BudgetCycle.cycle_period.desc()).all()

    report_list = []
    for cycle in cycles:
        total_bills_est = sum(b.estimated_amount for b in cycle.bills)
        total_bills_act = sum(b.actual_amount for b in cycle.bills)
        
        # Debt sprint progress for this specific month
        debt_paid = sum(t.amount for t in cycle.transactions if t.tx_type == 'debt_payment')
        
        report_list.append({
            "period": cycle.cycle_period, # e.g. "2026-04"
            "savings_on_bills": total_bills_est - total_bills_act,
            "debt_crushed": debt_paid,
            "is_current": cycle.cycle_period == get_current_cycle_info()[0]
        })
        
    return report_list

@app.patch("/api/budget/bills/{bill_id}/skip")
def skip_and_save_bill(
    bill_id: int, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    bill = db.query(models.MonthlyBill).filter(
        models.MonthlyBill.id == bill_id, 
        models.MonthlyBill.user_id == current_user.id
    ).first()

    if not bill:
        raise HTTPException(status_code=404)

    # We force actual_amount to stay exactly where it is (e.g., $0)
    # and mark it as paid. Your aggregator will see $0 spent, 
    # and the full estimate will flow back to pocket money.
    bill.is_paid = True
    
    db.commit()
    return {"status": "savings_unlocked", "saved_amount": bill.estimated_amount - bill.actual_amount}


# --- CARDS & LOANS CRUD ENDPOINTS ---

@app.get("/api/budget/cards", response_model=List[schemas.CreditCardResponse])
def get_user_cards(
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    return db.query(models.CreditCard).filter(
        models.CreditCard.user_id == current_user.id,
        models.CreditCard.is_active == True
    ).all()

@app.post("/api/budget/cards", response_model=schemas.CreditCardResponse)
def add_user_card(
    card_in: schemas.CreditCardCreate, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    new_card = models.CreditCard(
        user_id=current_user.id,
        name=card_in.name,
        total_limit=card_in.total_limit,
        current_balance=card_in.current_balance,
        card_type=card_in.card_type
    )
    db.add(new_card)
    db.commit()
    db.refresh(new_card)
    return new_card

@app.patch("/api/budget/cards/{card_id}", response_model=schemas.CreditCardResponse)
def update_user_card(
    card_id: uuid.UUID,
    card_update: schemas.CreditCardUpdate, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    card = db.query(models.CreditCard).filter(
        models.CreditCard.id == card_id, 
        models.CreditCard.user_id == current_user.id
    ).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card or Loan not found")
        
    update_data = card_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(card, key, value)
        
    db.commit()
    db.refresh(card)
    return card

@app.delete("/api/budget/cards/{card_id}")
def delete_user_card(
    card_id: uuid.UUID, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    card = db.query(models.CreditCard).filter(
        models.CreditCard.id == card_id, 
        models.CreditCard.user_id == current_user.id
    ).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card or Loan not found")
        
    db.delete(card)
    db.commit()
    return {"status": "success"}

# --- DELETE INCREMENTAL BILL PAYMENT ---
@app.delete("/api/budget/bills/payments/{payment_id}")
def delete_bill_payment(
    payment_id: int, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    payment = db.query(models.BillPayment).join(models.MonthlyBill).filter(
        models.BillPayment.id == payment_id, 
        models.MonthlyBill.user_id == current_user.id
    ).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    
    # Subtract from bill's actual_amount
    bill = payment.bill
    bill.actual_amount -= payment.amount
    if bill.actual_amount < 0:
        bill.actual_amount = 0.0
    bill.is_paid = False
    
    db.delete(payment)
    db.commit()
    return {"status": "success"}


# --- AI FINANCIAL ADVISOR ENDPOINT ---

@app.get("/api/budget/advisor")
def get_budget_advice(
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user)
):
    # 1. Fetch current status
    status_data = get_budget_status(db, current_user)
    
    # 2. Construct the prompt
    bills_est = sum(b.estimated_amount for b in status_data['bills'])
    bills_act = sum(b.actual_amount for b in status_data['bills'])
    
    prompt = f"""
    Analyze the following user's monthly budget status and provide 3 short, actionable, and encouraging financial tips or savings recommendations in standard dollar representation. 
    Keep each tip under 12 words, and do not include markdown styling like asterisks or numbers in the tip text. Return exactly 3 tips.

    User Status:
    - Monthly Income: ${status_data['monthly_income']:,.2f}
    - Remaining Pocket Money (War Chest): ${status_data['pocket_money_remaining']:,.2f}
    - Weekly Allowance (remaining): ${status_data['weekly_allowance']:,.2f}
    - Days until payday (25th): {status_data['days_until_payday']} days
    - Monthly Bills / Budgets Target: ${bills_est:,.2f}
    - Monthly Bills / Budgets Spent: ${bills_act:,.2f}
    - Outstanding Liabilities: ${status_data['total_debt']:,.2f}
    - Sprint Payoff Target: ${status_data['sprint_target_payment']:,.2f} (Progress: {status_data['progress_percent']:.1f}%)
    """
    
    try:
        response = client.chat.completions.create(
            model='Meta-Llama-3.3-70B-Instruct',
            messages=[
                {"role": "system", "content": "You are a friendly, expert personal financial advisor and savings coach. Provide exactly 3 short bullet points, each starting with a dash (-), with no intro or outro text. Do not use asterisks, numbers, or bullet headers."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=300
        )
        text_content = response.choices[0].message.content
        
        # Parse bullets
        tips = [line.strip("- ").strip() for line in text_content.strip().split("\n") if line.strip().startswith("-")]
        
        # Fallback if parsing failed
        if len(tips) < 3:
            tips = [line.strip().strip("-").strip() for line in text_content.strip().split("\n") if line.strip()][:3]
            
        # Final fallback check
        while len(tips) < 3:
            tips.append("Create a savings buffer by transferring unspent pocket money to savings.")
            
        return {"tips": tips[:3]}
    except Exception as e:
        print(f"Advisor error: {e}")
        return {"tips": [
            "Limit non-essential spending to keep your pocket money pool healthy.",
            "Pay off higher-interest cards first to optimize your debt sprint.",
            "Review recurring bills to find additional cash to roll over next month."
        ]}