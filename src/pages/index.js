// src/pages/index.js
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const MODELS = [
  { id: "llama3.1-8b", label: "Llama 3.1 8B (rápido)" },
  { id: "llama3.1-70b", label: "Llama 3.1 70B (potente)" },
  { id: "gpt-oss-120b", label: "GPT OSS 120B (potente)" }
];

const PROVIDER_INFO = {
  name: "Cerebras",
  url: "https://cerebras.ai"
};

export default function Home() {
  const [messages, setMessages] = useState([
    { role: "assistant", content: `¡Hola! Soy tu agente de IA potenciado por **${PROVIDER_INFO.name}**. ¿En qué puedo ayudarte hoy?` }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [model, setModel] = useState("llama3.1-8b");
  const [projectName, setProjectName] = useState("Mi Agente");

  // 🔧 CORRECCIÓN: Obtener nombre del proyecto dinámicamente
  useEffect(() => {
    if (typeof window !== 'undefined') {
      let name = "muuu"; // Fallback al nombre generado
      
      // Si estamos en Vercel, extraer solo la primera parte del hostname
      if (window.location.hostname.includes('vercel.app')) {
        const hostname = window.location.hostname;
        // Para URLs como: test5-7k6nj906b-jarcvon663-8369s.vercel.app
        // Tomamos solo la primera parte antes del primer guión
        const firstPart = hostname.split('-')[0];
        if (firstPart && firstPart !== 'www') {
          name = firstPart.charAt(0).toUpperCase() + firstPart.slice(1);
        }
      } else if (window.location.hostname !== 'localhost') {
        // Para otros dominios, tomar el nombre antes del primer punto
        const domainParts = window.location.hostname.split('.');
        if (domainParts[0] && domainParts[0] !== 'www') {
          name = domainParts[0].charAt(0).toUpperCase() + domainParts[0].slice(1);
        }
      }
      
      setProjectName(name);
    }
  }, []);

  // 💾 Cargar historial de mensajes
  useEffect(() => {
    try {
      const saved = localStorage.getItem("jarc:messages");
      if (saved) {
        setMessages(JSON.parse(saved));
      }
    } catch (e) {
      console.warn('Error loading messages:', e);
    }
  }, []);

  // 💾 Guardar historial de mensajes
  useEffect(() => {
    try {
      localStorage.setItem("jarc:messages", JSON.stringify(messages));
    } catch (e) {
      console.warn('Error saving messages:', e);
    }
  }, [messages]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("jarc:model");
      if (saved && MODELS.some(m => m.id === saved)) {
        setModel(saved);
      }
    } catch (e) {
      console.warn('Error accessing localStorage:', e);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("jarc:model", model);
    } catch (e) {
      console.warn('Error saving to localStorage:', e);
    }
  }, [model]);

  async function send(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const next = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, model }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessages(prev => [...next, { role: "assistant", content: data.reply || "Sin respuesta" }]);
      } else {
        const errMsg = data?.error || "Error hablando con la IA.";
        setMessages(prev => [...next, { role: "assistant", content: `❌ **Error**: ${errMsg}` }]);
      }
    } catch (err) {
      console.error('Chat error:', err);
      setMessages(prev => [...next, { role: "assistant", content: "❌ **Error**: No se pudo conectar con la IA." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="chat-container">
      <header className="chat-header">
        <h1>🤖 {projectName} IA</h1>
        <p className="subtitle">
          Potenciado por <strong>{PROVIDER_INFO.name}</strong> • 
          <a href={PROVIDER_INFO.url} target="_blank" rel="noopener noreferrer">
            Más info
          </a>
        </p>
      </header>

      <div className="model-selector">
        <label>🧠 Modelo:</label>
        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          disabled={loading}
        >
          {MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
        <div className="current-model">
          {MODELS.find(m => m.id === model)?.label || model}
        </div>
      </div>

      <div className="chat-box">
        {messages.map((m, i) => {
          const isUser = m.role === "user";
          return (
            <div key={i} className={"message-row " + (isUser ? "user" : "assistant")}>
              <div className={"message " + (isUser ? "user-msg" : "assistant-msg")}>
                {isUser ? (
                  <span>{m.content}</span>
                ) : (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
                )}
              </div>
            </div>
          );
        })}
        {loading && (
          <div className="message-row assistant">
            <div className="message assistant-msg loading">
              <span>Pensando...</span>
              <div className="typing-indicator">
                <span></span><span></span><span></span>
              </div>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={send} className="chat-form">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={loading ? "Esperando respuesta..." : "Escribe tu mensaje…"}
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()}>
          {loading ? "⏳" : "🚀"}
        </button>
      </form>

      <div className="footer">
        <span>Creado con ❤️ por <strong>JARC-AI</strong></span>
      </div>
    </div>
  );
}
