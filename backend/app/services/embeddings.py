from google import genai
from google.genai import types
from typing import List
from app.config import settings


class Embedder:
    def __init__(self):
        if not settings.GEMINI_API_KEY:
            raise ValueError("GEMINI_API_KEY environment variable is not set.")

        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
        self.model = settings.EMBEDDING_MODEL

    def get_embedding(self, text: str) -> List[float]:
        """
        Generate embedding for a single text query.
        Uses task_type="RETRIEVAL_QUERY" for optimal search performance.
        """
        result = self.client.models.embed_content(
            model=self.model,
            contents=text,
            config=types.EmbedContentConfig(task_type="RETRIEVAL_QUERY"),
        )
        return list(result.embeddings[0].values)

    def get_embeddings(self, texts: List[str]) -> List[List[float]]:
        """
        Generate embeddings for a list of document chunks.
        Splits request into batches to avoid exceeding API limits.
        Uses task_type="RETRIEVAL_DOCUMENT" for embedding documents.
        """
        if not texts:
            return []

        batch_size = 50  # Safe batch size to avoid hitting payloads or rate limits
        all_embeddings = []

        for i in range(0, len(texts), batch_size):
            batch = texts[i : i + batch_size]
            result = self.client.models.embed_content(
                model=self.model,
                contents=batch,
                config=types.EmbedContentConfig(task_type="RETRIEVAL_DOCUMENT"),
            )
            all_embeddings.extend([list(e.values) for e in result.embeddings])

        return all_embeddings
