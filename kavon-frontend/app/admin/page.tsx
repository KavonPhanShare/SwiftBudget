"use client";
import React, { useState, useEffect } from 'react';
import { UserCheck, ShieldAlert, Trash2, LogOut, PlusCircle, Layout, User, XCircle } from 'lucide-react';

const API_URL = 'https://conchological-nontypographical-racheal.ngrok-free.dev';

export default function AdminPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [token, setToken] = useState('');
  const [projects, setProjects] = useState([]);
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [projectUrl, setProjectUrl] = useState(''); 

  const fetchData = async (authToken: string) => {
    try {
      const headers = { 'Authorization': `Bearer ${authToken}`, 'ngrok-skip-browser-warning': 'true' };
      const [projRes, userRes] = await Promise.all([
        fetch(`${API_URL}/api/projects/`),
        fetch(`${API_URL}/api/admin/users/pending`, { headers })
      ]);
      if (projRes.ok) setProjects(await projRes.json());
      if (userRes.ok) setPendingUsers(await userRes.json());
    } catch (err) {
      console.error("Failed to fetch admin data", err);
    }
  };

  useEffect(() => {
    if (isLoggedIn && token) fetchData(token);
  }, [isLoggedIn, token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new URLSearchParams();
    formData.append('username', username);
    formData.append('password', password);

    const res = await fetch(`${API_URL}/api/token`, {
      method: 'POST',
      body: formData,
      headers: { 'ngrok-skip-browser-warning': 'true' }
    });

    if (res.ok) {
      const data = await res.json();
      if (data.role !== 'admin') {
        alert("ACCESS DENIED: Administrator privileges required.");
        return;
      }
      setToken(data.access_token);
      setIsLoggedIn(true);
    } else {
      alert("Unauthorized: Check credentials.");
    }
  };

  const handleApproveUser = async (userId: number) => {
    await fetch(`${API_URL}/api/admin/users/${userId}/approve`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    fetchData(token);
  };

  // --- NEW REJECT LOGIC ---
  const handleRejectUser = async (userId: number) => {
    if (!confirm("Permanently delete this registration request?")) return;
    const res = await fetch(`${API_URL}/api/admin/users/${userId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) fetchData(token);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch(`${API_URL}/api/projects/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ title, description: desc, project_url: projectUrl }),
    });
    const projectData = await res.json();
    if (file && projectData.id) {
      const imageData = new FormData();
      imageData.append('file', file);
      await fetch(`${API_URL}/api/projects/${projectData.id}/upload-image`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: imageData,
      });
    }
    setLoading(false);
    setTitle(''); setDesc(''); setProjectUrl(''); setFile(null);
    fetchData(token);
    alert("Project Published!");
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete project?")) return;
    await fetch(`${API_URL}/api/projects/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    fetchData(token);
  };

  const handleClearGuestbook = async () => {
    if (!confirm("☢️ WIPE GUESTBOOK?")) return;
    await fetch(`${API_URL}/api/guestbook/clear-all`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    alert("Guestbook cleared.");
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 text-white">
        <div className="bg-slate-800 p-10 rounded-[2.5rem] shadow-2xl w-full max-w-sm border border-slate-700">
          <div className="flex justify-center mb-6 text-indigo-500"><ShieldAlert size={48} /></div>
          <h1 className="text-3xl font-black mb-2 text-center italic uppercase tracking-tighter">Admin Access</h1>
          <form onSubmit={handleLogin} className="space-y-4 mt-6">
            <input 
              type="text" placeholder="Admin Username" 
              className="w-full p-4 rounded-2xl bg-slate-900 border border-slate-700 outline-none focus:border-indigo-500 font-bold text-white"
              value={username} onChange={e => setUsername(e.target.value)}
            />
            <input 
              type="password" placeholder="Admin Password" 
              className="w-full p-4 rounded-2xl bg-slate-900 border border-slate-700 outline-none focus:border-indigo-500 font-bold text-white"
              value={password} onChange={e => setPassword(e.target.value)}
            />
            <button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl transition shadow-xl active:scale-95">
              Enter Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center gap-8 text-slate-900 font-sans">
      
      {/* 1. User Approval Section */}
      <div className="w-full max-w-2xl bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200">
        <h2 className="text-xl font-black mb-6 flex items-center gap-2 text-slate-900">
            <UserCheck className="text-emerald-600" /> Pending Approvals
        </h2>
        <div className="space-y-4">
          {pendingUsers.length === 0 && <p className="text-sm text-slate-400 font-black uppercase text-center py-4 tracking-widest">No requests found</p>}
          {pendingUsers.map(u => (
            <div key={u.id} className="flex items-center justify-between p-5 bg-slate-100 rounded-3xl border border-slate-200">
              <div>
                <p className="font-black text-slate-900 leading-tight">{u.username}</p>
                <p className="text-[11px] font-black text-indigo-600 uppercase tracking-tighter">{u.email}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleRejectUser(u.id)} className="p-3 bg-rose-100 text-rose-600 rounded-2xl hover:bg-rose-600 hover:text-white transition-all active:scale-90">
                    <Trash2 size={18} />
                </button>
                <button onClick={() => handleApproveUser(u.id)} className="bg-emerald-600 text-white px-6 py-2 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-emerald-700 shadow-md active:scale-95">
                    Approve
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. New Project Section */}
      <div className="w-full max-w-2xl bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black flex items-center gap-2 text-slate-900"><PlusCircle className="text-indigo-600" /> New Project</h2>
          <button onClick={() => setIsLoggedIn(false)} className="p-2 text-slate-400 hover:text-rose-500 transition-colors"><LogOut size={20}/></button>
        </div>
        <form onSubmit={handleCreateProject} className="space-y-4">
          <input type="text" placeholder="Title" className="w-full p-4 border-2 border-slate-100 rounded-2xl font-bold bg-slate-50 text-slate-900 outline-none focus:border-indigo-600 focus:bg-white" value={title} onChange={e => setTitle(e.target.value)} required />
          <textarea placeholder="Description" className="w-full p-4 border-2 border-slate-100 rounded-2xl font-bold bg-slate-50 text-slate-900 outline-none focus:border-indigo-600 focus:bg-white" rows={3} value={desc} onChange={e => setDesc(e.target.value)} required />
          <input type="text" placeholder="GitHub/Live URL" className="w-full p-4 border-2 border-slate-100 rounded-2xl font-mono text-sm bg-slate-50 text-slate-900 outline-none focus:border-indigo-600 focus:bg-white" value={projectUrl} onChange={e => setProjectUrl(e.target.value)} />
          <input type="file" className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-6 file:rounded-full file:border-0 file:bg-indigo-700 file:text-white hover:file:bg-indigo-800 cursor-pointer" onChange={e => setFile(e.target.files?.[0] || null)} />
          <button type="submit" disabled={loading} className="w-full bg-slate-900 text-white py-5 rounded-3xl font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all">
            {loading ? 'Processing...' : 'Publish to Portfolio'}
          </button>
        </form>
      </div>

      {/* 3. Manage Section */}
      <div className="w-full max-w-2xl bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200">
        <h2 className="text-xl font-black mb-6 flex items-center gap-2 text-slate-900"><Layout className="text-indigo-600" /> Portfolio Content</h2>
        <div className="grid gap-3">
          {projects.map((p: any) => (
            <div key={p.id} className="flex items-center justify-between p-5 bg-slate-100 rounded-3xl border border-slate-200 group hover:border-indigo-200 transition-colors">
              <span className="font-black text-slate-900 text-sm">{p.title}</span>
              <button onClick={() => handleDelete(p.id)} className="text-rose-500 p-3 hover:bg-rose-50 rounded-2xl transition-all"><Trash2 size={18}/></button>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Danger Zone */}
      <div className="w-full max-w-2xl bg-rose-50 p-8 rounded-[2.5rem] border-2 border-rose-100 mb-10">
        <h2 className="text-xl font-black text-rose-700 uppercase tracking-tighter mb-4">Danger Zone</h2>
        <div className="flex items-center justify-between p-5 bg-white rounded-3xl border border-rose-100 shadow-sm">
          <div>
            <p className="font-black text-slate-900 text-sm">Clear Guestbook</p>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight">Wipe all visitor entries</p>
          </div>
          <button onClick={handleClearGuestbook} className="bg-rose-600 hover:bg-rose-700 text-white font-black px-6 py-3 rounded-2xl text-[10px] uppercase tracking-widest shadow-md active:scale-90 transition-all">
            NUKE_MESSAGES
          </button>
        </div>
      </div>
    </div>
  );
}