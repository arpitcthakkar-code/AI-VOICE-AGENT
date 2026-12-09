export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  preferred_language: string;
  is_admin: boolean;
}

export interface Meeting {
  id: string;
  room_code: string;
  title: string;
  host_id: string;
  is_active: boolean;
  is_recorded: boolean;
  created_at: string;
}

export interface Participant {
  user_id: string;
  name: string;
  language: string;
  is_speaking?: boolean;
  voice_meta?: Record<string, unknown>;
}

export interface Caption {
  speaker_id: string;
  speaker_name: string;
  original_text: string;
  translated_text: string;
  source_language: string;
  target_language: string;
  emotion: string;
  timestamp: number;
}

export type WsMessage =
  | { type: "joined"; meeting_id: string; participants: Participant[] }
  | { type: "caption"; speaker_id: string; speaker_name: string; original_text: string; translated_text: string; source_language: string; target_language: string; emotion: string }
  | { type: "audio"; speaker_id: string; audio: string; target_language: string }
  | { type: "participant_joined"; user_id: string; name: string }
  | { type: "participant_left"; user_id: string }
  | { type: "error"; message: string };

export const SUPPORTED_LANGUAGES = [
  { code: "en", name: "English", flag: "🇺🇸" },
  { code: "gu", name: "Gujarati", flag: "🇮🇳" },
  { code: "hi", name: "Hindi", flag: "🇮🇳" },
  { code: "mr", name: "Marathi", flag: "🇮🇳" },
  { code: "bn", name: "Bengali", flag: "🇧🇩" },
  { code: "ta", name: "Tamil", flag: "🇮🇳" },
  { code: "te", name: "Telugu", flag: "🇮🇳" },
  { code: "pa", name: "Punjabi", flag: "🇮🇳" },
  { code: "ur", name: "Urdu", flag: "🇵🇰" },
  { code: "ar", name: "Arabic", flag: "🇸🇦" },
  { code: "fr", name: "French", flag: "🇫🇷" },
  { code: "de", name: "German", flag: "🇩🇪" },
  { code: "es", name: "Spanish", flag: "🇪🇸" },
  { code: "zh", name: "Chinese", flag: "🇨🇳" },
  { code: "ja", name: "Japanese", flag: "🇯🇵" },
  { code: "ko", name: "Korean", flag: "🇰🇷" },
] as const;
