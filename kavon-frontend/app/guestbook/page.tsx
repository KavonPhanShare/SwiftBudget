"use client";
import { useState, useEffect } from 'react';

export default function Guestbook() {
  const [messages, setMessages] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Use variables for your URLs to make them easy to change
  const API_BASE = "https://conchological-nontypographical-racheal.ngrok-free.dev/api";
  const WS_URL = "wss://conchological-nontypographical-racheal.ngrok-free.dev/api/ws/events";

  useEffect(() => {
    // 1. Initial Load
    fetch(`${API_BASE}/guestbook`)
      .then(res => res.json())
      .then(data => setMessages(data))
      .catch(err => console.error("Could not load messages:", err));

    // 2. Real-time Listener
    const socket = new WebSocket(WS_URL);

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'NEW_GUESTBOOK_MESSAGE') {
        // We use the functional update (prev => ...) to avoid closure stale state
        setMessages((prev) => {
            // Check if message already exists to prevent duplicates
            if (prev.find(m => m.id === data.payload.id)) return prev;
            return [data.payload, ...prev];
        });
      }
    };

    return () => socket.close();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msg || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await fetch(`${API_BASE}/guestbook?name=${encodeURIComponent(name)}&message=${encodeURIComponent(msg)}`, {
        method: 'POST'
      });
      setMsg(''); // Clear input
      setName(''); // Optional: clear name too or keep it for repeat posters
    } catch (err) {
      console.error("Failed to send message:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white p-8 md:p-24 font-mono">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-black mb-2 italic tracking-tighter">GUEST_BOOK</h1>
        <p className="text-slate-500 text-xs mb-8">NODE_LOCATION: RASPBERRY_PI_4B</p>

        {/* --- FORM SECTION --- */}
        <form onSubmit={handleSubmit} className="space-y-4 mb-16 bg-slate-900/40 p-6 rounded-2xl border border-slate-800">
          
          {/* Name Input */}
          <div className="space-y-1">
            <label className="text-sm text-slate-500 uppercase tracking-widest ml-1">
              NAME <span className="text-slate-700">(Optional)</span>
            </label>
            <input 
              type="text" 
              placeholder="Anonymous Guest" 
              className="w-full bg-black border border-slate-800 p-3 rounded-lg focus:border-blue-500 outline-none transition-all text-sm"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {/* Message Input */}
          <div className="space-y-1">
            <label className="text-sm text-slate-500 uppercase tracking-widest ml-1">
              MESSAGE
            </label>
            <textarea 
              placeholder="Write a message..." 
              className="w-full bg-black border border-slate-800 p-3 rounded-lg focus:border-blue-500 outline-none h-32 resize-none transition-all text-sm"
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              required
            />
          </div>

          <button 
            disabled={isSubmitting}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 py-3 font-bold rounded-lg transition-all shadow-lg shadow-blue-900/20 text-sm"
          >
            {isSubmitting ? "UPLOADING..." : "SEND"}
          </button>
        </form>

        <div className="space-y-6">
          {messages.map((m, i) => (
            <div key={m.id || i} className="group border-l-2 border-slate-800 hover:border-blue-500 bg-slate-900/20 p-4 rounded-r-xl transition-all animate-in fade-in slide-in-from-left duration-500">
              <div className="flex justify-between items-center mb-2">
                <span className="text-blue-400 font-bold">{m.name}</span>
                <span className="text-[10px] text-slate-600">
                  {m.created_at ? new Date(m.created_at).toLocaleTimeString() : 'Just now'}
                </span>
              </div>
              <p className="text-slate-300 text-sm leading-relaxed">{m.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}