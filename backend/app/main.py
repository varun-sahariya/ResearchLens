from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routes import document, chat

app = FastAPI(
    title="ResearchLens API",
    description="Conversational RAG document assistant powered by FastAPI, FAISS, and Gemini — with multi-turn memory.",
    version="2.0.0"
)

# Add CORS Middleware to enable communication with the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API endpoints under /api namespace
app.include_router(document.router, prefix="/api", tags=["Document"])
app.include_router(chat.router, prefix="/api", tags=["Chat"])

@app.get("/")
async def health_check():
    return {
        "status": "healthy",
        "service": "ResearchLens API",
        "models": {
            "embedding": settings.EMBEDDING_MODEL,
            "chat": settings.CHAT_MODEL,
        },
        "features": ["conversational_memory", "page_citations", "faiss_vector_search"],
    }
