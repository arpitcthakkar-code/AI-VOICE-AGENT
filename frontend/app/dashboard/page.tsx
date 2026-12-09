"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Globe, Plus, Video, Clock, Users, LogOut, Mic, Settings } from "lucide-react";
import { meetingApi } from "@/lib/api";
import { Meeting } from "@/types";
import { formatDuration } from "@/lib/utils";

export default function DashboardPage() {
  const router = useRouter();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) { router.push("/login"); return; }
    meetingApi.list().then((r) => setMeetings(r.data)).catch(() => {});
  }, [router]);

  async function createMeeting() {
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const res = await meetingApi.create({ title: newTitle, is_recorded: false });
      router.push(`/meeting/${res.data.room_code}`);
    } finally {
      setCreating(false);
    }
  }

  async function joinMeeting() {
    if (!joinCode.trim()) return;
    try {
      await meetingApi.join(joinCode.trim().toLowerCase());
      router.push(`/meeting/${joinCode.trim().toLowerCase()}`);
    } catch {
      alert("Meeting not found or has ended.");
    }
  }

  function logout() {
    localStorage.removeItem("access_token");
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-64 glass border-r border-slate-800 flex flex-col z-30">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-2 font-bold text-lg text-white">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            VoiceTranslate
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          <Link href="/dashboard" className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-blue-600/10 text-blue-400 font-medium text-sm">
            <Video className="w-4 h-4" /> Meetings
          </Link>
          <Link href="/dashboard/voice" className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white text-sm transition-colors">
            <Mic className="w-4 h-4" /> Voice Profile
          </Link>
          <Link href="/dashboard/settings" className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white text-sm transition-colors">
            <Settings className="w-4 h-4" /> Settings
          </Link>
        </nav>
        <div className="p-4 border-t border-slate-800">
          <button onClick={logout} className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-red-400 text-sm transition-colors">
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Main */}
      <div className="ml-64 p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 mt-1">Start or join a multilingual meeting</p>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-4 max-w-lg mb-10">
          <button
            onClick={() => setShowCreate(true)}
            className="card hover:border-blue-500/40 transition-colors cursor-pointer text-left group"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-600/10 group-hover:bg-blue-600/20 flex items-center justify-center mb-3 transition-colors">
              <Plus className="w-5 h-5 text-blue-400" />
            </div>
            <h3 className="font-semibold text-white">New Meeting</h3>
            <p className="text-slate-400 text-sm mt-1">Start an instant meeting</p>
          </button>
          <button
            onClick={() => setShowJoin(true)}
            className="card hover:border-blue-500/40 transition-colors cursor-pointer text-left group"
          >
            <div className="w-10 h-10 rounded-lg bg-green-600/10 group-hover:bg-green-600/20 flex items-center justify-center mb-3 transition-colors">
              <Users className="w-5 h-5 text-green-400" />
            </div>
            <h3 className="font-semibold text-white">Join Meeting</h3>
            <p className="text-slate-400 text-sm mt-1">Enter a room code</p>
          </button>
        </div>

        {/* Create modal */}
        {showCreate && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className="card w-full max-w-md">
              <h2 className="text-xl font-bold text-white mb-4">Start New Meeting</h2>
              <input
                className="input-field mb-4"
                placeholder="Meeting title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                autoFocus
              />
              <div className="flex gap-3">
                <button onClick={() => setShowCreate(false)} className="btn-ghost flex-1">Cancel</button>
                <button onClick={createMeeting} disabled={creating} className="btn-primary flex-1 disabled:opacity-50">
                  {creating ? "Creating..." : "Start Meeting"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Join modal */}
        {showJoin && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
            <div className="card w-full max-w-md">
              <h2 className="text-xl font-bold text-white mb-4">Join Meeting</h2>
              <input
                className="input-field mb-4"
                placeholder="Enter room code (e.g. abc-def-ghi)"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                autoFocus
              />
              <div className="flex gap-3">
                <button onClick={() => setShowJoin(false)} className="btn-ghost flex-1">Cancel</button>
                <button onClick={joinMeeting} className="btn-primary flex-1">Join</button>
              </div>
            </div>
          </div>
        )}

        {/* Recent meetings */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">Recent Meetings</h2>
          {meetings.length === 0 ? (
            <div className="card text-center py-12 text-slate-500">
              <Clock className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>No meetings yet. Start one above!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {meetings.map((m) => (
                <div key={m.id} className="card flex items-center justify-between hover:border-slate-600 transition-colors">
                  <div>
                    <h3 className="font-medium text-white">{m.title}</h3>
                    <p className="text-slate-400 text-sm mt-0.5">
                      {m.room_code} · {new Date(m.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${m.is_active ? "bg-green-500/10 text-green-400" : "bg-slate-700 text-slate-400"}`}>
                      {m.is_active ? "Live" : "Ended"}
                    </span>
                    {m.is_active && (
                      <Link href={`/meeting/${m.room_code}`} className="btn-primary text-sm px-4 py-1.5">
                        Rejoin
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
