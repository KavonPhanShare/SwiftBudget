"use client";

import { useEffect, useState } from 'react';

export default function LiveFeed() {
  const [logs, setLogs] = useState<any[]>([]); // For one-time events
  const [systemStats, setSystemStats] = useState<any>(null); // For the live card
  const [status, setStatus] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');

  useEffect(() => {
    const socket = new WebSocket('wss://conchological-nontypographical-racheal.ngrok-free.dev/api/ws/events');

    socket.onopen = () => setStatus('connected');
    socket.onclose = () => setStatus('disconnected');

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      if (data.type === 'SYSTEM_STATS') {
        // Update the single stats card
        setSystemStats(data);
      } else {
        // It's a log event (like PROJECT_DELETED), add to list
        setLogs((prev) => [data, ...prev].slice(0, 5));
      }
    };

    return () => socket.close();
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0b] text-slate-200 p-6 font-mono">
      <div className="max-w-4xl mx-auto">
        {/* ... Header stays the same ... */}

        <div className="grid gap-6">
          {/* THE SINGLE PERSISTENT STATS CARD */}
          {systemStats && (
            <div className="bg-slate-900 border-2 border-blue-500/50 p-6 rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.2)]">
               <div className="flex justify-between items-center mb-4">
                  <h2 className="text-blue-400 font-bold text-sm tracking-tighter italic">LIVE_CORE_METRICS</h2>
                  <span className="text-[10px] text-slate-500">POLLING_INTERVAL: 10S</span>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <div className="flex justify-between text-xs mb-2"><span>CPU_LOAD</span><span>{systemStats.cpu}%</span></div>
                    <div className="h-2 bg-slate-800 rounded-full"><div className="h-full bg-blue-500 transition-all duration-1000" style={{ width: `${systemStats.cpu}%` }} /></div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-2"><span>MEM_USAGE</span><span>{systemStats.ram}%</span></div>
                    <div className="h-2 bg-slate-800 rounded-full"><div className="h-full bg-cyan-500 transition-all duration-1000" style={{ width: `${systemStats.ram}%` }} /></div>
                  </div>
               </div>
            </div>
          )}

          {/* THE ACTIVITY LOGS (Only for alerts) */}
          <div className="space-y-2">
            <h3 className="text-[10px] text-slate-500 uppercase tracking-[0.2em] mb-4">Activity_Logs</h3>
            {logs.length === 0 && <p className="text-xs text-slate-700 italic">No recent alerts...</p>}
            {logs.map((log, i) => (
              <div key={i} className="text-xs p-3 bg-slate-900/30 border border-slate-800 rounded flex justify-between">
                <span className="text-purple-400">[{log.type}]</span>
                <span className="text-slate-400">{log.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}