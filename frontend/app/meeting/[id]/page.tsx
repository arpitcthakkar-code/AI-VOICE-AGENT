"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  Mic, MicOff, PhoneOff, Globe, Users, MessageSquare,
  Volume2, VolumeX, Settings, Copy, Check
} from "lucide-react";
import { useTranslationWS } from "@/hooks/useTranslationWS";
import { SUPPORTED_LANGUAGES, Caption } from "@/types";
import { cn } from "@/lib/utils";

function CaptionBubble({ caption }: { caption: Caption }) {
  const isTranslated = caption.original_text !== caption.translated_text;
  return (
    <div className="glass rounded-xl p-4 space-y-2">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-xs font-bold text-white">
          {caption.speaker_name.charAt(0).toUpperCase()}
        </div>
        <span className="text-sm font-medium text-white">{caption.speaker_name}</span>
        {caption.emotion !== "neutral" && (
          <span className="text-xs text-slate-500 capitalize">[{caption.emotion}]</span>
        )}
      </div>
      {isTranslated && (
        <p className="text-slate-400 text-sm italic">&ldquo;{caption.original_text}&rdquo;</p>
      )}
      <p className="text-white">&ldquo;{caption.translated_text}&rdquo;</p>
    </div>
  );
}

export default function MeetingRoomPage() {
  const router = useRouter();
  const params = useParams();
  const roomCode = params.id as string;

  const [userId] = useState(() => `user_${Math.random().toString(36).slice(2, 10)}`);
  const [displayName] = useState(() => {
    if (typeof window !== "undefined") return localStorage.getItem("user_name") || "You";
    return "You";
  });
  const [preferredLanguage, setPreferredLanguage] = useState("en");
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [showParticipants, setShowParticipants] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [copied, setCopied] = useState(false);
  const captionsRef = useRef<HTMLDivElement>(null);

  const { connected, participants, captions, isSpeaking, startMicrophone, stopMicrophone, disconnect } =
    useTranslationWS({
      meetingId: roomCode,
      userId,
      displayName,
      preferredLanguage,
    });

  useEffect(() => {
    if (captionsRef.current) {
      captionsRef.current.scrollTop = captionsRef.current.scrollHeight;
    }
  }, [captions]);

  async function toggleMic() {
    if (audioEnabled) {
      stopMicrophone();
      setAudioEnabled(false);
    } else {
      await startMicrophone();
      setAudioEnabled(true);
    }
  }

  function leaveMeeting() {
    disconnect();
    router.push("/dashboard");
  }

  function copyRoomCode() {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="h-screen bg-slate-950 flex flex-col">
      {/* Top bar */}
      <div className="h-14 glass border-b border-slate-800 flex items-center justify-between px-6 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span className="text-white font-medium text-sm">Meeting: {roomCode}</span>
          <button onClick={copyRoomCode} className="text-slate-500 hover:text-white transition-colors">
            {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-slate-400" />
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-sm text-white rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.flag} {l.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <div className={cn("w-2 h-2 rounded-full", connected ? "bg-green-400" : "bg-yellow-400")} />
          <span className="text-slate-400">{connected ? "Connected" : "Connecting..."}</span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-400">{participants.length + 1} participant{participants.length !== 0 ? "s" : ""}</span>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Participants grid */}
        <div className="flex-1 p-6 grid grid-cols-2 md:grid-cols-3 gap-4 auto-rows-max content-start">
          {/* Self tile */}
          <div className="glass rounded-2xl aspect-video flex flex-col items-center justify-center relative overflow-hidden">
            <div className="w-16 h-16 rounded-full bg-blue-600 flex items-center justify-center text-2xl font-bold text-white mb-2">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <p className="text-white text-sm font-medium">{displayName}</p>
            <p className="text-slate-400 text-xs">
              {SUPPORTED_LANGUAGES.find((l) => l.code === preferredLanguage)?.flag}{" "}
              {SUPPORTED_LANGUAGES.find((l) => l.code === preferredLanguage)?.name}
            </p>
            {isSpeaking && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-end gap-0.5 h-5 voice-wave">
                {[1, 2, 3, 4, 5].map((i) => (
                  <span key={i} className="w-0.5" style={{ height: "60%" }} />
                ))}
              </div>
            )}
          </div>

          {/* Remote participants */}
          {participants.map((p) => (
            <div key={p.user_id} className="glass rounded-2xl aspect-video flex flex-col items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-purple-600 flex items-center justify-center text-2xl font-bold text-white mb-2">
                {p.name.charAt(0).toUpperCase()}
              </div>
              <p className="text-white text-sm font-medium">{p.name}</p>
              <p className="text-slate-400 text-xs">
                {SUPPORTED_LANGUAGES.find((l) => l.code === p.language)?.flag}{" "}
                {SUPPORTED_LANGUAGES.find((l) => l.code === p.language)?.name}
              </p>
            </div>
          ))}
        </div>

        {/* Captions panel */}
        {showCaptions && (
          <div className="w-80 glass border-l border-slate-800 flex flex-col flex-shrink-0">
            <div className="p-4 border-b border-slate-800">
              <h3 className="text-sm font-semibold text-white">Live Captions</h3>
              <p className="text-xs text-slate-500 mt-0.5">Translated in real time</p>
            </div>
            <div ref={captionsRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {captions.length === 0 ? (
                <div className="text-center text-slate-600 text-sm pt-8">
                  Captions will appear here when someone speaks
                </div>
              ) : (
                captions.map((c, i) => <CaptionBubble key={i} caption={c} />)
              )}
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="h-20 glass border-t border-slate-800 flex items-center justify-center gap-4 flex-shrink-0">
        <button
          onClick={toggleMic}
          className={cn(
            "w-12 h-12 rounded-full flex items-center justify-center transition-all",
            audioEnabled
              ? "bg-blue-600 hover:bg-blue-700 text-white"
              : "bg-slate-700 hover:bg-slate-600 text-slate-300"
          )}
        >
          {audioEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </button>

        <button
          onClick={() => setSpeakerEnabled(!speakerEnabled)}
          className={cn(
            "w-12 h-12 rounded-full flex items-center justify-center transition-all",
            speakerEnabled
              ? "bg-slate-700 hover:bg-slate-600 text-white"
              : "bg-slate-800 hover:bg-slate-700 text-slate-500"
          )}
        >
          {speakerEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
        </button>

        <button
          onClick={() => setShowCaptions(!showCaptions)}
          className={cn(
            "w-12 h-12 rounded-full flex items-center justify-center transition-all",
            showCaptions
              ? "bg-blue-600/20 hover:bg-blue-600/30 text-blue-400"
              : "bg-slate-700 hover:bg-slate-600 text-slate-400"
          )}
        >
          <MessageSquare className="w-5 h-5" />
        </button>

        <button
          onClick={() => setShowParticipants(!showParticipants)}
          className="w-12 h-12 rounded-full bg-slate-700 hover:bg-slate-600 text-slate-300 flex items-center justify-center transition-all"
        >
          <Users className="w-5 h-5" />
        </button>

        <div className="w-px h-8 bg-slate-700" />

        <button
          onClick={leaveMeeting}
          className="h-12 px-6 rounded-full bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 font-medium transition-all"
        >
          <PhoneOff className="w-5 h-5" />
          Leave
        </button>
      </div>
    </div>
  );
}
