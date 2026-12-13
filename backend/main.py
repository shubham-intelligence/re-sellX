"""
ReSellX Backend Entry Point for Render Deployment
This module imports the FastAPI app from app.main to serve as the entry point.
"""
from app.main import app

__all__ = ["app"]
