from google import genai
from typing import List, Dict, Any
from app.config import settings
from app.services.embeddings import Embedder
from app.services.vector_store import VectorStoreManager

# Maximum number of prior conversation turns to inject into the prompt
MAX_HISTORY_TURNS = 10


class RAGPipeline:
    def __init__(self):
        if not settings.GEMINI_API_KEY:
            raise ValueError("GEMINI_API_KEY environment variable is not set.")

        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
        self.embedder = Embedder()
        self.vector_store = VectorStoreManager()
        self.chat_model = settings.CHAT_MODEL

    def query_document(
        self,
        doc_id: str,
        question: str,
        history: List[Dict[str, str]] = None,
        k: int = 5,
    ) -> Dict[str, Any]:
        """
        Runs the full RAG process:
        1. Generates query vector embedding.
        2. Performs similarity search in FAISS.
        3. Formats retrieved chunks + conversation history into a prompt.
        4. Invokes the Gemini model.
        5. Returns the answer with page-level citations.

        Args:
            doc_id:   Unique ID of the uploaded document.
            question: The user's current question.
            history:  List of previous turns [{role: "user"|"assistant", content: str}].
            k:        Number of top chunks to retrieve.
        """
        if history is None:
            history = []

        # Step 1: Embed the user's question
        query_vector = self.embedder.get_embedding(question)

        # Step 2: Retrieve similar chunks
        retrieved_chunks = self.vector_store.search(doc_id, query_vector, k=k)

        if not retrieved_chunks:
            return {
                "answer": (
                    "I couldn't find relevant information in the document to answer that question. "
                    "Try rephrasing, or ask about a different topic covered in the document."
                ),
                "citations": [],
            }

        # Step 3: Build context block with citation labels
        context_parts = []
        citations = []

        for idx, chunk in enumerate(retrieved_chunks, start=1):
            context_parts.append(
                f"Source [{idx}] (Page {chunk['page']}):\n{chunk['text']}"
            )
            citations.append(
                {"id": idx, "page": chunk["page"], "text": chunk["text"]}
            )

        context_block = "\n\n".join(context_parts)

        # Step 4: Build conversation history block (capped at MAX_HISTORY_TURNS)
        recent_history = history[-MAX_HISTORY_TURNS:]
        history_block = ""
        if recent_history:
            lines = []
            for turn in recent_history:
                role_label = "User" if turn.get("role") == "user" else "Assistant"
                lines.append(f"{role_label}: {turn.get('content', '').strip()}")
            history_block = (
                "Previous conversation (for context only — do not answer old questions again):\n"
                + "\n".join(lines)
                + "\n\n"
            )

        # Step 5: Construct the full prompt
        system_instruction = (
            "You are a helpful and precise document assistant named ResearchLens. "
            "Answer the user's question using ONLY the provided document context. "
            "If the context does not contain enough information, say: "
            "'I cannot find the answer in the document.' "
            "Do not use outside knowledge or make up facts.\n\n"
            "When referencing a specific fact from the context, append the source number "
            "in brackets immediately after the sentence, e.g.: "
            "'Photosynthesis converts light to energy [1].'"
        )

        prompt = f"""{system_instruction}

{history_block}Document Context:
---
{context_block}
---

Current Question: {question}

Answer:"""

        # Step 6: Query Gemini via the new Interactions API
        interaction = self.client.interactions.create(
            model=self.chat_model,
            input=prompt,
        )

        return {
            "answer": interaction.output_text.strip(),
            "citations": citations,
        }
