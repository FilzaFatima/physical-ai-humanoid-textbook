import { useState } from "react";

export default function Chatbot() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAsk = async () => {
    if (!question) return;
    setLoading(true);

    try {
      const res = await fetch("http://127.0.0.1:8000/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });

      const data = await res.json();
      setAnswer(data.answer);
    } catch (err) {
      console.error(err);
      setAnswer("Error: Could not reach backend.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ border: "1px solid #ccc", padding: "1rem", borderRadius: "8px", maxWidth: "600px" }}>
      <h3>Ask a question about the book</h3>
      <input
        type="text"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Type your question..."
        style={{ width: "100%", padding: "0.5rem", marginBottom: "0.5rem" }}
      />
      <button onClick={handleAsk} disabled={loading} style={{ padding: "0.5rem 1rem" }}>
        {loading ? "Loading..." : "Ask"}
      </button>
      {answer && (
        <div style={{ marginTop: "1rem", whiteSpace: "pre-wrap", background: "#f9f9f9", padding: "0.5rem", borderRadius: "5px" }}>
          <strong>Answer:</strong> {answer}
        </div>
      )}
    </div>
  );
}
