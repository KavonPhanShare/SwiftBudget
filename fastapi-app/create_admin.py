from database import SessionLocal
from models import User
# Updated the import name to match the new auth.py
from auth import get_password_hash

db = SessionLocal()

# Optional: Clear existing users so you don't get "Duplicate Username" errors
db.query(User).delete()

admin = User(
    username="kavon",
    email="kavonxcampbell@gmail.com",
    hashed_password=get_password_hash("testing123"),
    is_approved=True,
    role="admin"
)

db.add(admin)
db.commit()
db.close() # Good practice to close the session when done

print("Admin created successfully!")