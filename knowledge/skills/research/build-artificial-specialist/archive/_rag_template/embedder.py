"""Embedding backends: openrouter (default), gemini (direct), openai, local."""

import os
import sys

import numpy as np

from _rag import config

_MODEL = None
_GEMINI_READY = False
_OPENAI_CLIENT = None
_OPENROUTER_CLIENT = None


def _embed_local(texts: list[str]) -> np.ndarray:
    global _MODEL

    if _MODEL is None:
        from sentence_transformers import SentenceTransformer

        device = "cpu"
        if sys.platform == "darwin":
            import torch

            if torch.backends.mps.is_available():
                device = "mps"

        _MODEL = SentenceTransformer(config.LOCAL_MODEL, device=device)

    result = _MODEL.encode(
        texts,
        normalize_embeddings=True,
        convert_to_numpy=True,
        show_progress_bar=len(texts) > 8,
    )
    return np.asarray(result, dtype=np.float32)


def _embed_gemini(texts: list[str], task_type: str = "retrieval_document") -> np.ndarray:
    global _GEMINI_READY

    import google.generativeai as genai

    if not _GEMINI_READY:
        api_key = os.environ.get("GEMINI_API_KEY")
        if not api_key:
            raise RuntimeError(
                "GEMINI_API_KEY not set — export it or switch config.EMBED_BACKEND to 'local' or 'openai'"
            )
        genai.configure(api_key=api_key)
        _GEMINI_READY = True

    rows = []
    for text in texts:
        response = genai.embed_content(
            model=config.GEMINI_EMBED_MODEL,
            content=text,
            task_type=task_type,
        )
        rows.append(response["embedding"])

    arr = np.asarray(rows, dtype=np.float32)
    norms = np.linalg.norm(arr, axis=1, keepdims=True)
    return arr / np.maximum(norms, 1e-12)


def _embed_openai(texts: list[str]) -> np.ndarray:
    global _OPENAI_CLIENT

    if _OPENAI_CLIENT is None:
        api_key = os.environ.get("OPENAI_API_KEY")
        if not api_key:
            raise RuntimeError(
                "OPENAI_API_KEY not set — export it or switch config.EMBED_BACKEND to 'local' or 'gemini'"
            )
        from openai import OpenAI

        _OPENAI_CLIENT = OpenAI(api_key=api_key)

    # OpenAI accepts up to 2048 items per call; our corpus is far below that.
    resp = _OPENAI_CLIENT.embeddings.create(model=config.OPENAI_EMBED_MODEL, input=texts)
    arr = np.asarray([d.embedding for d in resp.data], dtype=np.float32)
    norms = np.linalg.norm(arr, axis=1, keepdims=True)
    return arr / np.maximum(norms, 1e-12)


def _embed_openrouter(texts: list[str]) -> np.ndarray:
    global _OPENROUTER_CLIENT

    if _OPENROUTER_CLIENT is None:
        api_key = os.environ.get("OPENROUTER_API_KEY")
        if not api_key:
            raise RuntimeError(
                "OPENROUTER_API_KEY not set — export it or switch config.EMBED_BACKEND"
            )
        from openai import OpenAI

        _OPENROUTER_CLIENT = OpenAI(
            api_key=api_key,
            base_url=config.OPENROUTER_BASE_URL,
            default_headers={
                "HTTP-Referer": "https://github.com/anthropics/claude-code",
                "X-Title": config.OPENROUTER_APP_NAME,
            },
        )

    resp = _OPENROUTER_CLIENT.embeddings.create(
        model=config.OPENROUTER_EMBED_MODEL,
        input=texts,
        encoding_format="float",  # Google embeddings via OpenRouter don't support base64
    )
    arr = np.asarray([d.embedding for d in resp.data], dtype=np.float32)
    norms = np.linalg.norm(arr, axis=1, keepdims=True)
    return arr / np.maximum(norms, 1e-12)


def embed(texts: list[str], *, for_query: bool = False) -> np.ndarray:
    if config.EMBED_BACKEND == "openrouter":
        return _embed_openrouter(texts)
    elif config.EMBED_BACKEND == "gemini":
        task = "retrieval_query" if for_query else "retrieval_document"
        return _embed_gemini(texts, task_type=task)
    elif config.EMBED_BACKEND == "openai":
        return _embed_openai(texts)
    elif config.EMBED_BACKEND == "local":
        return _embed_local(texts)
    else:
        raise ValueError(f"Invalid EMBED_BACKEND: {config.EMBED_BACKEND!r}")


def embed_one(text: str) -> np.ndarray:
    return embed([text], for_query=True)[0]
