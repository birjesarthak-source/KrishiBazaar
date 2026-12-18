import os
import datetime
from sqlalchemy import create_engine, Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker, relationship

SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./krishibazaar.db")

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    phone = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    role = Column(String, nullable=False)  # "farmer" or "customer"
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    products = relationship("Product", back_populates="farmer", cascade="all, delete-orphan")
    kyc = relationship("KYCProfile", back_populates="farmer", uselist=False, cascade="all, delete-orphan")


class KYCProfile(Base):
    __tablename__ = "kyc_profiles"

    id = Column(Integer, primary_key=True, index=True)
    farmer_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    aadhar_number = Column(String, nullable=False)
    pan_number = Column(String, nullable=False)
    farm_location = Column(String, nullable=False)
    land_area = Column(String, nullable=False)
    document_path = Column(String, nullable=True)
    status = Column(String, default="Pending")  # "Pending", "Verified", "Rejected"
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    farmer = relationship("User", back_populates="kyc")


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    farmer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String, index=True, nullable=False)
    category = Column(String, index=True, nullable=False)
    price = Column(Float, nullable=False)
    unit = Column(String, nullable=False)  # kg, quintal, dozen, litre
    quantity = Column(Float, nullable=False)
    min_order = Column(Float, default=1.0)
    grade = Column(String, default="Grade A")
    is_organic = Column(Boolean, default=False)
    harvest_date = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    image_url = Column(String, nullable=True)
    rating = Column(Float, default=4.8)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    farmer = relationship("User", back_populates="products")
    orders = relationship("Order", back_populates="product", cascade="all, delete-orphan")


class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    farmer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    customer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    customer_name = Column(String, nullable=False)
    customer_phone = Column(String, nullable=False)
    quantity = Column(Float, nullable=False)
    unit_price = Column(Float, nullable=False)
    total_price = Column(Float, nullable=False)
    delivery_address = Column(String, nullable=False)
    notes = Column(Text, nullable=True)
    status = Column(String, default="Pending")  # Pending, Accepted, Dispatched, Completed, Cancelled
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    product = relationship("Product", back_populates="orders")


class LiveMarketPrice(Base):
    __tablename__ = "live_market_prices"

    id = Column(Integer, primary_key=True, index=True)
    crop = Column(String, index=True, nullable=False)
    mandi = Column(String, nullable=False)
    current_price = Column(Float, nullable=False)
    unit = Column(String, default="quintal")
    change_pct = Column(Float, default=0.0)
    trend = Column(String, default="up")
    predicted_next_month = Column(Float, nullable=False)
    confidence = Column(String, default="94%")
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)


def init_db():
    Base.metadata.create_all(bind=engine)
