"use client";
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

export default function LiveChat() {
  const [messages, setMessages] = useState<any[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [userNameInput, setUserNameInput] = useState("");
  const [activeUser, setActiveUser] = useState("");
  const [connected, setConnected] = useState(false);
  
  const socketRef = useRef<WebSocket | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const WS_URL = "wss://conchological-nontypographical-racheal.ngrok-free.dev/api/ws/chat";

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = userNameInput.trim() || `Guest_${Math.floor(1000 + Math.random() * 9000)}`;
    setActiveUser(finalName);

    const socket = new WebSocket(`${WS_URL}/${finalName}`);

    socket.onopen = () => setConnected(true);
    
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      // Check if the incoming data is a User List update or a Message
      if (data.type === "USER_LIST") {
        setOnlineUsers(data.users);
      } else {
        setMessages((prev) => [...prev, data]);
      }
    };

    socket.onclose = () => setConnected(false);
    socketRef.current = socket;
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (socketRef.current && input.trim()) {
      socketRef.current.send(input);
      setInput("");
    }
  };

  // --- LOGIN SCREEN ---
  if (!connected) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-6 font-mono">
        <form onSubmit={handleJoin} className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl w-full max-w-md shadow-2xl transition-all">
          <h1 className="text-2xl font-black italic text-blue-500 mb-2 uppercase tracking-tighter">Enter_Feed</h1>
          <p className="text-zinc-500 text-[10px] mb-8 uppercase tracking-widest font-bold">Identity Verification Required</p>
          
          <input 
            type="text" 
            placeholder="Assign Name (or leave blank for Guest)" 
            className="w-full bg-black border border-zinc-800 rounded-xl p-4 mb-4 outline-none focus:border-blue-500 transition-all text-sm text-white"
            value={userNameInput}
            onChange={(e) => setUserNameInput(e.target.value)}
          />
          <button type="submit" className="w-full bg-blue-600 py-4 rounded-xl font-black text-white text-xs tracking-widest hover:bg-blue-500 transition-all shadow-lg shadow-blue-900/20">
            INITIALIZE_CONNECTION
          </button>
        </form>
      </div>
    );
  }

  // --- CHAT INTERFACE ---
  return (
    <main className="min-h-screen bg-[#050505] text-white p-4 md:p-8 font-mono flex flex-col items-center">
      <div className="w-full max-w-6xl flex h-[85vh] bg-zinc-900/20 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-sm">
        
        {/* LEFT SIDEBAR: ACTIVE USERS */}
        <div className="w-64 border-r border-zinc-800 bg-zinc-900/40 hidden md:flex flex-col">
          <div className="p-6 border-b border-zinc-800">
            <h3 className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Active_Nodes</h3>
            <div className="flex items-center gap-2 mt-2">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
              <p className="text-xs font-bold text-green-500">{onlineUsers.length} ONLINE</p>
            </div>
          </div>
          
          <div className="flex-grow overflow-y-auto p-4 space-y-2 scrollbar-hide">
            {onlineUsers.map((user) => (
              <div 
                key={user} 
                className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                  user === activeUser 
                  ? 'bg-blue-600/10 border-blue-500/50' 
                  : 'bg-zinc-800/20 border-zinc-800/50 hover:bg-zinc-800/40'
                }`}
              >
                <div className="w-2 h-2 rounded-full bg-zinc-700" />
                <span className="text-xs font-bold text-zinc-300 truncate">{user}</span>
                {user === activeUser && (
                  <span className="text-[8px] text-blue-500 font-black ml-auto tracking-tighter">YOU</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT SIDE: CHAT FEED */}
        <div className="flex-grow flex flex-col bg-transparent">
          {/* Header */}
          <div className="p-6 border-b border-zinc-800/50 flex justify-between items-center bg-zinc-900/40">
            <div>
              <h2 className="text-xl font-black italic tracking-tighter text-blue-500 uppercase">Live_Protocol_v1</h2>
              <p className="text-[9px] text-zinc-500 uppercase mt-1 tracking-widest font-bold">Channel: Main_Broadcasting</p>
            </div>
            <Link 
              href="/" 
              className="text-[10px] bg-zinc-800 hover:bg-red-900/20 hover:text-red-500 px-4 py-2 rounded-lg border border-zinc-700 transition-all uppercase font-black tracking-widest"
              onClick={() => socketRef.current?.close()}
            >
              Terminate_Link
            </Link>
          </div>

          {/* Messages Feed */}
          <div ref={scrollRef} className="flex-grow overflow-y-auto p-6 space-y-4 scrollbar-hide">
            {messages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.user === activeUser ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[80%] p-3 px-4 rounded-2xl text-sm transition-all ${
                  m.type === 'system' ? 'bg-zinc-800/30 text-zinc-500 italic text-[10px] border border-zinc-800 rounded-lg w-full text-center' : 
                  m.user === activeUser ? 'bg-blue-600 text-white rounded-tr-none shadow-lg shadow-blue-900/20' : 'bg-zinc-800 text-zinc-200 rounded-tl-none border border-zinc-700'
                }`}>
                  {m.type !== 'system' && (
                    <p className={`text-[9px] font-black mb-1 uppercase opacity-60 tracking-tighter ${m.user === activeUser ? 'text-blue-100' : 'text-blue-500'}`}>
                      {m.user}
                    </p>
                  )}
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          {/* Input Area */}
          <form onSubmit={sendMessage} className="p-4 bg-zinc-900/80 border-t border-zinc-800 flex gap-3">
            <input 
              className="flex-grow bg-black border border-zinc-800 rounded-xl p-3 px-4 outline-none focus:border-blue-500 text-sm transition-all text-white font-mono"
              placeholder="Input transmission..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              autoFocus
            />
            <button className="bg-blue-600 px-8 py-3 rounded-xl font-black text-xs hover:bg-blue-500 transition-all tracking-widest shadow-lg shadow-blue-900/20 text-white">
              SEND
            </button>
          </form>
        </div>
        
      </div>
    </main>
  );
}