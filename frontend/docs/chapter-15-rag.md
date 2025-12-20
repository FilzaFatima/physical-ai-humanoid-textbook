# Chapter 15: Knowledge Retrieval & RAG

Large Language Models (LLMs) have incredible general knowledge, but they have two major limitations:
1.  Their knowledge is **frozen in time**. An LLM only knows about information that existed in its training data, which might be years out of date.
2.  Their knowledge is **not specific to you**. An LLM doesn't know the contents of your company's private wiki, your robot's specific maintenance manual, or the details of your personal project.

How can we give a robot access to new, relevant, and private information without the massive cost and complexity of retraining the entire model?

The answer is a powerful technique called **Retrieval-Augmented Generation (RAG)**.

## Embeddings: The GPS of Meaning

We've touched on this before, but it's the absolute foundation of RAG. An **embedding** is a vector of numbers that acts as a numerical representation of a piece of data's *meaning*.
*   **Analogy:** Think of an embedding as a GPS coordinate for a concept. The phrase "how to bake bread" and a paragraph from a recipe book describing the process will be mapped to very similar coordinates in a high-dimensional "meaning space."
*   **The Process:** We use a powerful neural network, called an **embedding model** (e.g., `all-MiniLM-L6-v2`), to convert strings of text into these vectors. This is what allows us to search for information based on semantic meaning, not just keywords.

## Vector Databases: A Library for Meaning

You now have millions of text chunks converted into millions of vectors. A user asks a question, which you also convert into a vector. How do you find the 5 or 10 vectors in your database that are "closest" (most semantically similar) to the user's question vector?

A traditional database, which works on exact matches (like finding a specific name in a phone book), cannot do this. You need a **vector database**.
*   **Analogy:** A traditional database is a phone book organized alphabetically. A vector database is like a magical library organized by concept. When you ask for "stories about brave starship captains," it can instantly point you to books about Captain Kirk, Captain Picard, and Han Solo, even if they don't contain those exact words.

*   **How it Works:** A vector database uses specialized indexing algorithms (like **HNSW - Hierarchical Navigable Small Worlds**) to perform incredibly fast **Approximate Nearest Neighbor (ANN)** searches. It can find the most semantically similar vectors from a collection of billions in just milliseconds.

### Example: Qdrant
**Qdrant** is a popular, open-source vector database. Its key features include:
*   **Collections:** The top-level container for your vectors, similar to a table in a SQL database.
*   **Points:** The core data unit. Each point consists of:
    *   A high-dimensional **vector**.
    *   An optional JSON **payload** containing metadata (e.g., the original text, a source document name, a chapter number).
*   **Filtering:** This is a killer feature. Qdrant allows you to perform a semantic search *after* applying a metadata filter. For example, you could ask it to "Find the text most similar to my query, but only search within documents where `source='robot_manual.pdf'` and `page_number > 50`."

## The RAG Pipeline: Putting It All Together

RAG combines the power of a vector database's fast retrieval with an LLM's advanced reasoning and generation capabilities.

*   **Analogy:** You ask a world-class expert a very specific question. The expert doesn't just answer from memory (which might be faulty or out of date). Instead, they first turn to their personal, curated library (the **vector database**), pull out the most relevant articles and book chapters (**retrieve**), read them to get the specific facts, and then use their expertise to synthesize that information into a perfect, custom-written answer for you (**generate**).

This is the RAG workflow:

**1. Indexing (The Offline Step)**
First, you prepare your knowledge base.
*   **Load & Chunk:** You take your documents (e.g., PDF manuals, text files, web pages) and split them into small, digestible chunks (e.g., paragraphs or sentences).
*   **Embed:** You use an embedding model to convert each text chunk into a vector.
*   **Store:** You upload these vectors, along with their corresponding text and metadata, into a vector database like Qdrant. This only needs to be done once, or whenever your source documents change.

**2. Retrieval and Generation (The Online Step)**
This happens every time a user asks a question.

Here is a conceptual code example:
```python
from qdrant_client import QdrantClient
from sentence_transformers import SentenceTransformer
import openai

# --- Setup (done once) ---
# Initialize clients for the embedding model and the vector DB
embedding_model = SentenceTransformer('all-MiniLM-L6-v2')
vector_db = QdrantClient(":memory:") # Use an in-memory DB for this example
llm_client = openai.OpenAI()

# --- The RAG Pipeline ---
def answer_question(user_query: str):
    # 1. Embed the user's query using the same model as the documents.
    query_vector = embedding_model.encode(user_query).tolist()

    # 2. Retrieve relevant context from the vector database.
    search_results = vector_db.search(
        collection_name="robot_manuals",
        query_vector=query_vector,
        limit=3 # Get the top 3 most similar chunks
    )
    # The result contains the original text stored in the payload.
    retrieved_context = " ".join([hit.payload['text'] for hit in search_results])

    # 3. Augment the prompt for the LLM.
    # This is the key step! We combine the user's question with the retrieved context.
    augmented_prompt = f"""
    You are a helpful assistant for a robot technician.
    Using ONLY the following context, please answer the user's question.
    If the context does not contain the answer, say "I'm sorry, I don't have that information in my knowledge base."

    CONTEXT:
    ---
    {retrieved_context}
    ---

    USER'S QUESTION:
    {user_query}
    """

    # 4. Generate the final answer.
    response = llm_client.chat.completions.create(
        model="gpt-4",
        messages=[{"role": "user", "content": augmented_prompt}]
    )

    return response.choices[0].message.content

# --- Example Usage ---
# user_question = "How do I recalibrate the gripper's force sensor?"
# final_answer = answer_question(user_question)
# print(final_answer)
```
The result is an answer that is accurate, relevant, and grounded in your specific data, because the LLM is explicitly instructed to use the provided context.

## Failures and Mitigation

RAG is powerful, but it's not magic. It can fail in several ways:

*   **Failed Retrieval:** The vector search fails to find any relevant documents. This can happen if the user's query is too vague or uses very different terminology than the source documents.
    *   **Mitigation:** Use better embedding models. Also, check the similarity scores from the database. If the score for the top-retrieved document is low, it's a signal that the search quality is poor. In this case, the robot shouldn't try to answer; it should say, "I'm sorry, I couldn't find any specific information about that."
*   **Incorrect Retrieval:** The search finds documents that are semantically similar but factually incorrect or from the wrong domain.
    *   **Mitigation:** Use metadata filtering. If the user asks about the "robot arm," filter the search to only include documents where `source='arm_manual.pdf'`.
*   **LLM Hallucination:** The LLM, despite instructions, ignores the provided context and makes up an answer based on its own general knowledge.
    *   **Mitigation:** This is a prompt engineering problem. Your instructions in the augmented prompt need to be very clear and firm about using *only* the provided context. You can even instruct the model to provide citations from the context to support its answer.
