from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Dict
from app.services.rag import RAGPipeline

router = APIRouter()
rag_pipeline = None


def get_rag_pipeline():
    global rag_pipeline
    if rag_pipeline is None:
        try:
            rag_pipeline = RAGPipeline()
        except ValueError as e:
            raise HTTPException(status_code=500, detail=str(e))
    return rag_pipeline


class HistoryItem(BaseModel):
    role: str = Field(..., description="Either 'user' or 'assistant'")
    content: str = Field(..., description="The message text")


class ChatRequest(BaseModel):
    document_id: str = Field(..., description="The unique ID of the uploaded document")
    question: str = Field(..., description="The user's current question about the document")
    history: List[HistoryItem] = Field(
        default=[],
        description="Previous conversation turns for context (max 10 used)",
    )


@router.post("/chat")
async def chat_with_document(request: ChatRequest):
    pipeline = get_rag_pipeline()

    # Convert Pydantic models to plain dicts for the RAG layer
    history_dicts = [{"role": h.role, "content": h.content} for h in request.history]

    try:
        response = pipeline.query_document(
            doc_id=request.document_id,
            question=request.question,
            history=history_dicts,
        )
        return response
    except FileNotFoundError:
        raise HTTPException(
            status_code=404,
            detail=(
                "Document storage not found. It may have expired or been deleted. "
                "Please re-upload your PDF."
            ),
        )
    except Exception as e:
        error_str = str(e)
        if "API_KEY" in error_str or "api_key" in error_str.lower():
            raise HTTPException(
                status_code=500,
                detail="Google Gemini API key is missing or invalid on the backend server.",
            )
        raise HTTPException(
            status_code=500,
            detail=f"An error occurred during retrieval: {error_str}",
        )
