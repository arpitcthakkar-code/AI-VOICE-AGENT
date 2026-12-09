"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi } from "@/lib/api";
import { Users, BarChart3, Globe, Activity } from "lucide-react";

interface Analytics {
  total_users: number;
  total_meetings: number;
  total_translations: number;
  language_usage: { language: string; count: number }[];
  avg_translation_latency_ms: number;
}

interface AdminUser {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  preferred_language: string;
  created_at: string;
}

export default function AdminPage() {
  const router = useRouter();
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [tab, setTab] = useState<"analytics" | "users">("analytics");

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    if (!token) { router.push("/login"); return; }
    Promise.all([adminApi.getAnalytics(), adminApi.getUsers()])
      .then(([a, u]) => { setAnalytics(a.data); setUsers(u.data); })
      .catch(() => router.push("/dashboard"));
  }, [router]);

  async function banUser(userId: string) {
    if (!confirm("Ban this user?")) return;
    await adminApi.banUser(userId);
    setUsers((prev) => prev.map((u) => u.id === userId ? { ...u, is_active: false } : u));
  }

  return (
    <div className="min-h-screen bg-slate-950 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-2">Admin Panel</h1>
        <p className="text-slate-400 mb-8">Platform management and analytics</p>

        <div className="flex gap-2 mb-8">
          {(["analytics", "users"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                tab === t ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "analytics" && analytics && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Total Users", value: analytics.total_users, icon: Users },
                { label: "Total Meetings", value: analytics.total_meetings, icon: Activity },
                { label: "Translations", value: analytics.total_translations, icon: Globe },
                { label: "Avg Latency", value: `${analytics.avg_translation_latency_ms}ms`, icon: BarChart3 },
              ].map((stat) => (
                <div key={stat.label} className="card">
                  <stat.icon className="w-5 h-5 text-blue-400 mb-3" />
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                  <p className="text-slate-400 text-sm mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
            <div className="card">
              <h3 className="text-white font-semibold mb-4">Top Languages</h3>
              <div className="space-y-3">
                {analytics.language_usage.map((l) => (
                  <div key={l.language} className="flex items-center gap-4">
                    <span className="text-slate-400 text-sm w-24 uppercase">{l.language}</span>
                    <div className="flex-1 bg-slate-900 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${Math.min(100, (l.count / (analytics.total_translations || 1)) * 100)}%` }}
                      />
                    </div>
                    <span className="text-slate-400 text-sm w-16 text-right">{l.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "users" && (
          <div className="card overflow-hidden p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left text-slate-400 font-medium px-6 py-4">Name</th>
                  <th className="text-left text-slate-400 font-medium px-6 py-4">Email</th>
                  <th className="text-left text-slate-400 font-medium px-6 py-4">Language</th>
                  <th className="text-left text-slate-400 font-medium px-6 py-4">Status</th>
                  <th className="text-left text-slate-400 font-medium px-6 py-4">Joined</th>
                  <th className="px-6 py-4" />
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-slate-800 hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 text-white">{u.full_name}</td>
                    <td className="px-6 py-4 text-slate-400">{u.email}</td>
                    <td className="px-6 py-4 text-slate-400 uppercase">{u.preferred_language}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs ${u.is_active ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"}`}>
                        {u.is_active ? "Active" : "Banned"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      {u.is_active && (
                        <button onClick={() => banUser(u.id)} className="text-xs text-red-400 hover:text-red-300">
                          Ban
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
