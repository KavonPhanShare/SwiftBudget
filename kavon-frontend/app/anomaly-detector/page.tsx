"use client";
import React, { useState } from 'react';
import Link from 'next/link';

export default function AnomalyDetector() {
  const [inputData, setInputData] = useState("");
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const runAnalysis = async () => {
    setLoading(true);
    // Convert comma-separated string into an array of numbers
    const dataArray = inputData.split(',').map(n => parseFloat(n.trim())).filter(n => !isNaN(n));

    try {
      const res = await fetch('https://conchological-nontypographical-racheal.ngrok-free.dev/api/utils/analyze-anomalies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataArray)
      });
      const data = await res.json();
      setResults(data);
    } catch (err) {
      alert("Analysis failed. Check console.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-black text-white p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-black italic text-red-500 uppercase tracking-tighter">
            Anomaly_Detective_v1.0
          </h1>
          <p className="text-gray-400 font-mono text-sm mt-2">
            AI-powered outlier detection using Isolation Forest algorithms.
          </p>
        </div>

        {/* Input Area */}
        <div className="bg-gray-900 border border-gray-800 p-6 rounded-2xl">
          <label className="block text-xs font-mono mb-4 text-gray-500 uppercase">
            Paste Data (Comma-separated numbers)
          </label>
          <textarea 
            className="w-full h-32 bg-black border border-gray-800 rounded-xl p-4 font-mono text-sm text-green-500 focus:border-red-500 outline-none transition"
            placeholder="45.2, 48.1, 500.0, 44.9, 10.2..."
            value={inputData}
            onChange={(e) => setInputData(e.target.value)}
          />
          <button 
            onClick={runAnalysis}
            disabled={loading}
            className="mt-4 w-full bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-red-900/20"
          >
            {loading ? "RUNNING_ALGORITHM..." : "IDENTIFY ANOMALIES"}
          </button>
        </div>

        {/* Results Section */}
        {results && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-gray-900 p-4 rounded-xl border border-gray-800">
                <p className="text-xs text-gray-500 font-mono">TOTAL_POINTS</p>
                <p className="text-2xl font-bold">{results.summary.total_points}</p>
              </div>
              <div className="bg-gray-900 p-4 rounded-xl border border-red-900/30">
                <p className="text-xs text-red-500 font-mono">OUTLIERS_DETECTED</p>
                <p className="text-2xl font-bold text-red-500">{results.summary.anomalies_found}</p>
              </div>
            </div>

            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
              <table className="w-full text-left text-sm font-mono">
                <thead className="bg-gray-800 text-gray-400 uppercase text-[10px]">
                  <tr>
                    <th className="p-4">Index</th>
                    <th className="p-4">Value</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {results.data.map((item: any, idx: number) => (
                    <tr key={idx} className={`border-b border-gray-800 ${item.is_anomaly ? 'bg-red-950/20' : ''}`}>
                      <td className="p-4 text-gray-600">#{idx + 1}</td>
                      <td className="p-4 font-bold">{item.value.toFixed(2)}</td>
                      <td className="p-4">
                        {item.is_anomaly ? (
                          <span className="text-red-500 font-bold">🚨 ANOMALY</span>
                        ) : (
                          <span className="text-green-500">✓ NORMAL</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}