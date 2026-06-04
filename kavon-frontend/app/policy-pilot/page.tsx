"use client";
import React, { useState, useEffect, useRef } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export default function PolicyPilot() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingQuery, setLoadingQuery] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const API_BASE = "https://conchological-nontypographical-racheal.ngrok-free.dev";

  // Auto-scroll to bottom when new words arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const response = await fetch(`${API_BASE}/api/docs/upload`, { method: "POST", body: formData });
      const data = await response.json();
      alert(data.message || "Ingested!");
    } catch (err) { alert("Upload failed."); } 
    finally { setUploading(false); }
  };

  const handleQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query || loadingQuery) return;

    const userQuestion = query;
    setQuery("");
    setLoadingQuery(true);
    
    // Add user question and an empty assistant message to the list
    setMessages(prev => [
      ...prev, 
      { role: 'user', content: userQuestion },
      { role: 'assistant', content: "" }
    ]);

    try {
      const res = await fetch(`${API_BASE}/api/docs/chat?question=${encodeURIComponent(userQuestion)}`);
      if (!res.body) throw new Error("No response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        accumulated += chunk;

        // Update the last message in the array (the assistant's response)
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1].content = accumulated;
          return updated;
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingQuery(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#050505] text-zinc-300 p-4 md:p-8 font-mono selection:bg-blue-500/30">
      <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-6">
        
        {/* SIDEBAR: CONTROL PANEL */}
        <div className="lg:col-span-3 space-y-6">
          <div className="border-b border-zinc-800 pb-4">
            <h1 className="text-xl font-black text-blue-500 italic">PILOT_v1.0</h1>
            <p className="text-[10px] text-zinc-600 uppercase tracking-widest mt-1">Status: Online</p>
          </div>

          <section className="bg-zinc-900/40 border border-zinc-800/50 p-5 rounded-2xl">
            <p className="text-[10px] font-bold text-zinc-500 mb-4 tracking-widest">INGESTION_MODULE</p>
            <form onSubmit={handleUpload} className="space-y-4">
              <label className="block border border-dashed border-zinc-800 rounded-xl p-4 text-center cursor-pointer hover:border-zinc-600 transition-all">
                <input type="file" accept=".pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} className="hidden" />
                <span className="text-[10px] text-zinc-500">{file ? file.name : "CHOOSE_PDF"}</span>
              </label>
              <button disabled={uploading || !file} className="w-full bg-zinc-100 text-black text-[10px] font-black py-3 rounded-xl hover:bg-blue-500 hover:text-white transition-all disabled:opacity-10">
                {uploading ? "ANALYZING..." : "UPLOAD_TO_PI"}
              </button>
            </form>
          </section>
        </div>

        {/* MAIN: CHAT INTERFACE */}
        <section className="lg:col-span-9 flex flex-col h-[85vh] bg-zinc-900/20 border border-zinc-800/50 rounded-3xl overflow-hidden">
          
          {/* CHAT FEED */}
          <div ref={scrollRef} className="flex-grow overflow-y-auto p-6 space-y-8 scrollbar-hide">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center opacity-20 text-center">
                <div className="w-12 h-12 border border-zinc-500 rounded-full mb-4" />
                <p className="text-xs uppercase tracking-tighter">Neural Link Established. Awaiting Input.</p>
              </div>
            )}
            
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-4 ${m.role === 'user' ? 'justify-end' : 'justify-start animate-in fade-in'}`}>
                <div className={`max-w-[80%] rounded-2xl px-5 py-3 text-sm leading-relaxed ${
                  m.role === 'user' 
                  ? 'bg-blue-600 text-white rounded-tr-none' 
                  : 'bg-zinc-800/50 border border-zinc-700/50 text-zinc-200 rounded-tl-none'
                }`}>
                  <p className="text-[9px] font-bold mb-1 opacity-50 uppercase tracking-widest">
                    {m.role === 'user' ? 'Authorized_User' : 'DeepSeek_R1'}
                  </p>
                  <div className="whitespace-pre-wrap">{m.content}</div>
                </div>
              </div>
            ))}
          </div>

          {/* INPUT AREA */}
          <div className="p-6 bg-black/40 border-t border-zinc-800/50">
            <form onSubmit={handleQuery} className="relative flex items-center">
              <input 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask your local documents..."
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-2xl py-4 pl-6 pr-16 text-sm focus:outline-none focus:border-blue-500/50 transition-all"
              />
              <button disabled={loadingQuery} className="absolute right-3 p-2 text-blue-500 hover:text-blue-400 disabled:opacity-0 transition-all">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}