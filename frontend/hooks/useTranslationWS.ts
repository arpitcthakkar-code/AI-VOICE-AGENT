"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { Caption, Participant, WsMessage } from "@/types";
import { playAudioFromBase64 } from "@/lib/utils";

interface UseTranslationWSOptions {
  meetingId: string;
  userId: string;
  displayName: string;
  preferredLanguage: string;
  voiceMeta?: Record<string, unknown>;
}

export function useTranslationWS(options: UseTranslationWSOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [connected, setConnected] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [captions, setCaptions] = useState<Caption[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const connect = useCallback(async () => {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";
    const ws = new WebSocket(`${wsUrl}/ws/translate`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      ws.send(JSON.stringify({
        type: "join",
        meeting_id: options.meetingId,
        user_id: options.userId,
        display_name: options.displayName,
        preferred_language: options.preferredLanguage,
        voice_meta: options.voiceMeta || {},
      }));
    };

    ws.onmessage = (event) => {
      const msg: WsMessage = JSON.parse(event.data);

      if (msg.type === "joined") {
        setParticipants(msg.participants);
      } else if (msg.type === "caption") {
        setCaptions((prev) => [
          ...prev.slice(-49),
          {
            speaker_id: msg.speaker_id,
            speaker_name: msg.speaker_name,
            original_text: msg.original_text,
            translated_text: msg.translated_text,
            source_language: msg.source_language,
            target_language: msg.target_language,
            emotion: msg.emotion,
            timestamp: Date.now(),
          },
        ]);
      } else if (msg.type === "audio") {
        playAudioFromBase64(msg.audio).catch(console.error);
      } else if (msg.type === "participant_joined") {
        setParticipants((prev) => [
          ...prev,
          { user_id: msg.user_id, name: msg.name, language: "en" },
        ]);
      } else if (msg.type === "participant_left") {
        setParticipants((prev) => prev.filter((p) => p.user_id !== msg.user_id));
      }
    };

    ws.onclose = () => setConnected(false);
    ws.onerror = (e) => console.error("WS error", e);
  }, [options]);

  const startMicrophone = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, sampleRate: 16000 },
    });
    streamRef.current = stream;

    const recorder = new MediaRecorder(stream, { mimeType: "audio/webm;codecs=opus" });
    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = async (e) => {
      if (e.data.size === 0 || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
      const buffer = await e.data.arrayBuffer();
      const b64 = btoa(String.fromCharCode(...new Uint8Array(buffer)));
      wsRef.current.send(JSON.stringify({
        type: "audio_chunk",
        audio: b64,
        meeting_id: options.meetingId,
        user_id: options.userId,
      }));
    };

    recorder.start(500);
    setIsSpeaking(true);
  }, [options.meetingId, options.userId]);

  const stopMicrophone = useCallback(() => {
    mediaRecorderRef.current?.stop();
    streamRef.current?.getTracks().forEach((t) => t.stop());
    setIsSpeaking(false);
  }, []);

  const disconnect = useCallback(() => {
    stopMicrophone();
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "leave", meeting_id: options.meetingId }));
    }
    ws?.close();
  }, [stopMicrophone, options.meetingId]);

  useEffect(() => {
    connect();
    return () => {
      stopMicrophone();
      const ws = wsRef.current;
      if (ws) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "leave", meeting_id: options.meetingId }));
        }
        ws.close();
      }
    };
  }, []);

  return { connected, participants, captions, isSpeaking, startMicrophone, stopMicrophone, disconnect };
}
