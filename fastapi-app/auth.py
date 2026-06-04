import hashlib
import bcrypt
from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from database import get_db
import models

# Constants
SECRET_KEY = "4xDFC040@blc" 
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 480 # Extended to 8 hours for better dev UX

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/token")

# --- PASSWORD SECURITY ---

def authenticate_user(db: Session, username: str, password: str):
    """
    The Bridge: Finds the user and validates their credentials.
    Returns the user object if successful, None otherwise.
    """
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        return None
    
    # Check if the provided password matches the hash in the DB
    if not verify_password(password, user.hashed_password):
        return None
        
    return user

def get_password_hash(password: str) -> str:
    """Pre-hashes with SHA-256 then bcrypts to bypass 72-byte limit."""
    sha256_hash = hashlib.sha256(password.encode('utf-8')).hexdigest()
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(sha256_hash.encode('utf-8'), salt)
    return hashed.decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies the SHA-256 + Bcrypt combo."""
    sha256_hash = hashlib.sha256(plain_password.encode('utf-8')).hexdigest()
    try:
        return bcrypt.checkpw(
            sha256_hash.encode('utf-8'), 
            hashed_password.encode('utf-8')
        )
    except Exception:
        return False

# --- TOKEN MANAGEMENT ---

def create_access_token(data: dict, expires_delta: timedelta | None = None):
    """Generates the JWT 'Passport' for the user."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

# --- THE GATEKEEPER ---

async def get_current_user(
    token: str = Depends(oauth2_scheme), 
    db: Session = Depends(get_db)
):
    """
    Decodes the token and identifies the user.
    Used as a dependency in all secure routes.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    try:
        # Decode the JWT
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    # Find user in DB
    user = db.query(models.User).filter(models.User.username == username).first()
    if user is None:
        raise credentials_exception
        
    return user