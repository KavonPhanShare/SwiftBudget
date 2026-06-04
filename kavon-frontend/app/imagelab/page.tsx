"use client";

import { useState, useRef } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function ForensicsLab() {
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'upload' | 'camera'>('upload');
  const videoRef = useRef<HTMLVideoElement>(null);

  // --- CAMERA CONTROL ---
  const startCamera = async () => {
    setActiveTab('camera');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      alert("LENS_MODE requires camera permissions.");
      setActiveTab('upload');
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
    }
  };

  // --- CAPTURE + LIVE GPS ---
  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);

    // Grab Live GPS from Browser
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
            processFile(file, pos.coords.latitude, pos.coords.longitude);
            stopCamera();
            setActiveTab('upload');
          }
        }, 'image/jpeg');
      },
      () => {
        // Fallback if GPS fails
        canvas.toBlob((blob) => {
          if (blob) processFile(new File([blob], "capture.jpg", { type: "image/jpeg" }));
        }, 'image/jpeg');
      }
    );
  };

  // --- CORE LOGIC: Talking to the Pi ---
  const processFile = async (file: File, liveLat?: number, liveLon?: number) => {
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('https://conchological-nontypographical-racheal.ngrok-free.dev/forensics/analyze', {
        method: 'POST',
        body: formData,
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      let data = await res.json();

      // If it's a live capture (no EXIF metadata), inject our live sensors
      if (!data.location.latitude && liveLat) {
        data.location = {
          latitude: liveLat,
          longitude: liveLon,
          google_maps_link: `https://www.google.com/maps?q=${liveLat},${liveLon}`
        };
        data.highlights["Capture Method"] = "Live Browser Lens";
      }

      setReport(data);
    } catch (err) {
      console.error("Analysis Failed", err);
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = () => {
    if (!report) return;
    const doc = new jsPDF();
    doc.setFont("courier", "bold");
    doc.text("FORENSIC ANALYSIS REPORT", 14, 22);
    doc.setFontSize(8);
    doc.text(`FINGERPRINT: ${report.fingerprint_sha256}`, 14, 30);

    const tableData: any[][] = Object.entries(report.highlights).map(([k, v]) => [k, String(v)]);
    autoTable(doc, {
      startY: 40,
      head: [['INVESTIGATIVE METRIC', 'RESULT']],
      body: tableData,
      theme: 'grid',
      styles: { font: 'courier', fontSize: 9 }
    });

    if (report.location.latitude) {
      const finalY = (doc as any).lastAutoTable.finalY + 10;
      doc.text(`GEOSPATIAL INTEL: ${report.location.latitude}, ${report.location.longitude}`, 14, finalY);
    }
    doc.save(`Forensic_Report.pdf`);
  };

  return (
    <div className="min-h-screen bg-black text-slate-300 font-mono p-4 md:p-12">
      <div className="max-w-5xl mx-auto border border-slate-800 bg-[#050505] rounded-lg shadow-2xl overflow-hidden">
        
        {/* DASHBOARD HEADER */}
        <div className="bg-slate-900/80 p-4 border-b border-slate-800 flex justify-between items-center">
          <div className="flex flex-col">
            <span className="text-[10px] text-blue-500 font-bold tracking-[0.2em]">KAVON_FORENSICS_NODE_01</span>
            <h1 className="text-white text-lg font-black uppercase tracking-tighter">Digital Evidence Lab</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className={`w-2 h-2 rounded-full ${loading ? 'bg-blue-500 animate-ping' : 'bg-green-500 shadow-[0_0_8px_#22c55e]'}`}></span>
            <span className="text-[10px] text-slate-500 font-bold uppercase">{loading ? 'Processing' : 'System Ready'}</span>
          </div>
        </div>

        <div className="p-6 md:p-10 grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          {/* SECTION 1: DATA ACQUISITION */}
          <div className="space-y-6">
            <div className="flex bg-slate-950 p-1 rounded-md border border-slate-800">
              <button 
                onClick={() => { stopCamera(); setActiveTab('upload'); }}
                className={`flex-1 py-2 text-[10px] font-bold ${activeTab === 'upload' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500'}`}
              >
                [ FILE_MODE ]
              </button>
              <button 
                onClick={startCamera}
                className={`flex-1 py-2 text-[10px] font-bold ${activeTab === 'camera' ? 'bg-red-600 text-white shadow-lg' : 'text-slate-500'}`}
              >
                [ LENS_MODE ]
              </button>
            </div>

            <div className="relative aspect-video lg:aspect-square bg-black border border-slate-800 rounded-lg overflow-hidden flex items-center justify-center group">
              {activeTab === 'upload' ? (
                <div className="text-center p-4">
                  <input type="file" id="up" className="hidden" onChange={(e) => e.target.files?.[0] && processFile(e.target.files[0])} />
                  <label htmlFor="up" className="cursor-pointer">
                    <div className="text-4xl mb-3 opacity-50 group-hover:opacity-100 transition-opacity">📁</div>
                    <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">Awaiting Evidence</p>
                  </label>
                </div>
              ) : (
                <>
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  <button onClick={capturePhoto} className="absolute bottom-6 left-1/2 -translate-x-1/2 w-14 h-14 bg-red-600 rounded-full border-4 border-white/20 flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-2xl">
                    <div className="w-5 h-5 bg-white rounded-full"></div>
                  </button>
                </>
              )}
            </div>

            {report && (
              <button onClick={generatePDF} className="w-full bg-white text-black font-black py-4 text-[10px] uppercase tracking-widest hover:bg-blue-600 hover:text-white transition-all shadow-lg">
                &gt; Export Forensic Record (PDF)
              </button>
            )}
          </div>

          {/* SECTION 2: INVESTIGATIVE FINDINGS */}
          <div className="lg:col-span-2 space-y-6">
            {!report && !loading && (
              <div className="h-full border border-dashed border-slate-800 rounded-lg flex flex-col items-center justify-center p-12 opacity-30">
                <p className="text-[10px] font-bold tracking-[0.3em] text-center mb-2">SCAN_READY</p>
                <div className="w-24 h-[1px] bg-slate-700"></div>
              </div>
            )}

            {report && (
              <div className="animate-in fade-in duration-700">
                {/* BULLET POINT HIGHLIGHTS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {Object.entries(report.highlights).map(([label, val]: any) => (
                    <div key={label} className="bg-slate-900/40 border border-slate-800 p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="w-1.5 h-1.5 bg-blue-500"></div>
                        <span className="text-[9px] text-slate-500 font-bold uppercase">{label}</span>
                      </div>
                      <p className="text-white text-[12px] font-bold leading-tight break-all">{val}</p>
                    </div>
                  ))}
                </div>

                {/* ALERTS SECTION */}
                {report.alerts.length > 0 && (
                  <div className="bg-red-950/20 border-l-4 border-red-600 p-5 mb-6">
                    <h3 className="text-red-500 text-[10px] font-black uppercase tracking-widest mb-3 italic underline">Investigation Flags</h3>
                    {report.alerts.map((a: string, i: number) => (
                      <div key={i} className="flex gap-2 text-[11px] text-white font-bold mb-2">
                        <span className="text-red-600">»</span> {a}
                      </div>
                    ))}
                  </div>
                )}

                {/* GEOSPATIAL INTELLIGENCE */}
                {report.location.latitude && (
                  <div className="bg-blue-900/10 border border-blue-900/30 p-5 flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="w-full">
                      <p className="text-blue-500 text-[9px] font-black uppercase mb-1">Geographic Origin Identified</p>
                      <p className="text-white text-xs font-mono font-bold">POS: {report.location.latitude} , {report.location.longitude}</p>
                    </div>
                    <a href={report.location.google_maps_link} target="_blank" className="w-full md:w-auto bg-blue-600 text-white text-[10px] font-black px-6 py-3 text-center uppercase tracking-widest hover:bg-blue-500 transition-colors">
                      VIEW_SAT_MAP
                    </a>
                  </div>
                )}

                {/* RAW LOGS */}
                <details className="mt-8 border-t border-slate-800 pt-6 group">
                  <summary className="text-[10px] text-slate-600 cursor-pointer uppercase font-black tracking-[0.2em] group-hover:text-slate-400 transition-colors">
                    Access_Raw_Data_Stream [+]
                  </summary>
                  <pre className="mt-4 p-5 bg-black text-[10px] text-green-700/80 border border-slate-900 overflow-auto max-h-48 scrollbar-hide">
                    {JSON.stringify(report.raw_metadata_dump, null, 2)}
                  </pre>
                </details>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}