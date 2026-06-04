from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# The Connection String
# 'db' matches the service name in the YAML above
SQLALCHEMY_DATABASE_URL = "postgresql://kavon:testing123@kavon-postgres:5432/homelab_db"

# Create the engine
# 'db' is the name of your postgres container in docker-compose
engine = create_engine(SQLALCHEMY_DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# Dependency to get the database session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()