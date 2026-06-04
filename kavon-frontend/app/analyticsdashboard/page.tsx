"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, LineChart, Line 
} from 'recharts';

export default function AnalyticsPage() {
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState({ avg_cpu: 0, peak_cpu: 0, avg_temp: 0 });
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      const [historyRes, summaryRes] = await Promise.all([
        fetch('https://conchological-nontypographical-racheal.ngrok-free.dev/api/analytics/system-history'),
        fetch('https://conchological-nontypographical-racheal.ngrok-free.dev/api/analytics/system-summary')
      ]);

      const historyData = await historyRes.json();
      const summaryData = await summaryRes.json();

      const formattedData = historyData.map((d: any) => ({
        ...d,
        time: new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }));

      setData(formattedData);
      setSummary(summaryData);
      setLoading(false);
    } catch (err) {
      console.error("Analytics fetch failed", err);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 60000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return (
    <div className="min-h-screen bg-black flex items-center justify-center text-blue-500 font-mono">
      LOADING_SYSTEM_INTELLIGENCE...
    </div>
  );

  return (
    <main className="min-h-screen bg-black text-gray-100 p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-gray-800 pb-6">
          <div>
            <h1 className="text-4xl font-black tracking-tighter text-white">SYSTEM_METRICS</h1>
            <p className="text-gray-500 font-mono text-sm">Real-time telemetry from Raspberry Pi Homelab</p>
          </div>
          <Link href="/" className="text-sm border border-gray-700 px-4 py-2 rounded-full hover:bg-white hover:text-black transition">
            ← BACK_TO_HOME
          </Link>
        </div>
        <Link href="/analyticsdashboard" className="flex items-center gap-2 px-4 py-2 bg-gray-900 border border-gray-800 rounded-full hover:border-blue-500 transition-all group">
            <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            <span className="text-xs font-mono text-gray-400 group-hover:text-white uppercase tracking-widest">
                System_Status: ONLINE
            </span>
            </Link>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard label="AVERAGE_CPU" value={`${summary.avg_cpu}%`} color="text-blue-500" />
          <StatCard label="PEAK_LOAD" value={`${summary.peak_cpu}%`} color="text-red-500" />
          <StatCard label="THERMAL_SENSE" value={`${summary.avg_temp}°C`} color="text-green-500" />
        </div>

        {/* Main Chart */}
        <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-2xl shadow-2xl">
          <h3 className="text-lg font-bold mb-6 text-gray-400 font-mono italic">// CPU_USAGE_HISTORY</h3>
          <div className="h-[400px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#262626" vertical={false} />
                <XAxis dataKey="time" stroke="#525252" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#525252" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0a0a0a', border: '1px solid #262626', borderRadius: '12px' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="cpu_usage" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorCpu)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </main>
  );
}

function StatCard({ label, value, color }: { label: string, value: string, color: string }) {
  return (
    <div className="bg-gray-900/50 border border-gray-800 p-6 rounded-2xl">
      <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest mb-1">{label}</p>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
    </div>
  );
}