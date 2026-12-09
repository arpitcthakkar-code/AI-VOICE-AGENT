"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Upload, CheckCircle, AlertCircle, Play, Square } from "lucide-react";
import { voiceApi } from "@/lib/api";

export default function VoiceProfilePage() {
  const [profile, setProfile] = useState<{ is_ready: boolean; clone_engine?: string } | null>(null);
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    voiceApi.getProfile().then((r) => setProfile(r.data)).catch(() => {});
  }, []);

  async function startRecording() {
    chunksRef.current = [];
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    mediaRecorderRef.current = recorder;
    recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
    recorder.onstop = () => {
      setAudioBlob(new Blob(chunksRef.current, { type: "audio/webm" }));
      stream.getTracks().forEach((t) => t.stop());
    };
    recorder.start();
    setRecording(true);
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  async function uploadSample() {
    if (!audioBlob) return;
    setUploading(true);
    try {
      const file = new File([audioBlob], "sample.webm", { type: "audio/webm" });
      await voiceApi.uploadSample(file);
      setSuccess(true);
      setProfile({ is_ready: true });
    } catch {
      alert("Upload failed. Make sure your recording is at least 10 seconds.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-2">Voice Profile</h1>
        <p className="text-slate-400 mb-8">
          Record a 15–30 second sample so VoiceTranslate can clone your voice for translations.
        </p>

        {profile?.is_ready && (
          <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/30 rounded-xl mb-6">
            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
            <div>
              <p className="text-green-400 font-medium">Voice profile ready</p>
              <p className="text-green-400/70 text-sm">Engine: {profile.clone_engine}</p>
            </div>
          </div>
        )}

        <div className="card space-y-6">
          <div className="flex items-start gap-4 p-4 bg-blue-500/5 border border-blue-500/20 rounded-xl">
            <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-slate-400">
              <p className="font-medium text-slate-300 mb-1">Recording tips</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Find a quiet room with no background noise</li>
                <li>Speak naturally and clearly for 15–30 seconds</li>
                <li>Read a paragraph aloud — varied sentence types work best</li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center gap-4">
            <button
              onClick={recording ? stopRecording : startRecording}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                recording ? "bg-red-600 hover:bg-red-700 animate-pulse" : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {recording ? <Square className="w-8 h-8 text-white" /> : <Mic className="w-8 h-8 text-white" />}
            </button>
            <p className="text-slate-400 text-sm">
              {recording ? "Recording... click to stop" : "Click to start recording"}
            </p>
          </div>

          {audioBlob && !success && (
            <button
              onClick={uploadSample}
              disabled={uploading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              {uploading ? "Uploading & Cloning..." : "Save Voice Profile"}
            </button>
          )}

          {success && (
            <div className="text-center text-green-400 font-medium">
              Voice profile saved successfully!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
