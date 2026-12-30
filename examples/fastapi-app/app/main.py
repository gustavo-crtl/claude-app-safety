from fastapi import FastAPI

from .database import Base, engine
from .routers import admin, ask, auth, notes, orders

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Notes and orders", debug=True)

app.include_router(auth.router)
app.include_router(notes.router)
app.include_router(orders.router)
app.include_router(admin.router)
app.include_router(ask.router)
