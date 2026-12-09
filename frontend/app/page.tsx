import Link from "next/link";
import { Globe, Mic, Users, Zap, Shield, Languages } from "lucide-react";

const features = [
  { icon: Mic, title: "Voice Cloning", desc: "Every translation sounds like YOU — your voice, tone, and emotion preserved." },
  { icon: Globe, title: "16 Languages", desc: "English, Gujarati, Hindi, Arabic, French, Japanese, and 10 more." },
  { icon: Zap, title: "< 2s Latency", desc: "STT < 300ms · Translation < 200ms · Voice synthesis < 500ms." },
  { icon: Users, title: "Multi-Participant", desc: "Everyone hears the meeting in their own language, simultaneously." },
  { icon: Languages, title: "Emotion Preserved", desc: "Excitement, seriousness, humor — all carry through the translation." },
  { icon: Shield, title: "Enterprise Security", desc: "End-to-end encryption, JWT auth, rate limiting, SOC2-ready." },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 glass border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl text-white">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            VoiceTranslate
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="btn-ghost text-sm">Sign In</Link>
            <Link href="/signup" className="btn-primary text-sm">Get Started Free</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-40 pb-24 px-6 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm mb-8">
          <Zap className="w-3.5 h-3.5" />
          Real-time AI Translation · Sub-2-second latency
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold text-white max-w-4xl mx-auto leading-tight">
          Speak Any Language.{" "}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">
            Hear Yours.
          </span>
        </h1>
        <p className="mt-6 text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
          VoiceTranslate translates live meetings in real time — preserving every speaker&apos;s voice, tone, and emotion. Like Google Meet, but everyone speaks your language.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/signup" className="btn-primary text-base px-8 py-3 rounded-xl">
            Start Free Meeting
          </Link>
          <Link href="/dashboard" className="btn-ghost text-base px-8 py-3 rounded-xl border border-slate-700">
            View Dashboard
          </Link>
        </div>

        {/* Animated demo bar */}
        <div className="mt-16 max-w-3xl mx-auto glass rounded-2xl p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="flex gap-1 items-end h-8 voice-wave">
              {[16, 24, 12, 28, 20, 16, 24, 12].map((h, i) => (
                <span key={i} style={{ height: `${h}px` }} />
              ))}
            </div>
            <div className="text-left">
              <p className="text-xs text-slate-500">John (English)</p>
              <p className="text-white font-medium">&ldquo;Welcome to today&apos;s meeting, everyone!&rdquo;</p>
            </div>
          </div>
          <div className="h-px bg-slate-700 mb-4" />
          <div className="grid grid-cols-3 gap-4 text-sm">
            {[
              { lang: "🇮🇳 Rahul", text: "आज की मीटिंग में आपका स्वागत है!" },
              { lang: "🇫🇷 Marie", text: "Bienvenue à la réunion d'aujourd'hui !" },
              { lang: "🇯🇵 Yuki", text: "本日のミーティングへようこそ！" },
            ].map((item) => (
              <div key={item.lang} className="bg-slate-900 rounded-lg p-3">
                <p className="text-slate-500 text-xs mb-1">{item.lang}</p>
                <p className="text-slate-200 text-xs leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-white text-center mb-4">Everything You Need</h2>
          <p className="text-slate-400 text-center mb-16 max-w-xl mx-auto">
            Enterprise-grade multilingual communication — zero setup for participants.
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="card group hover:border-blue-500/40 transition-colors">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center mb-4 group-hover:bg-blue-500/20 transition-colors">
                  <f.icon className="w-5 h-5 text-blue-400" />
                </div>
                <h3 className="text-white font-semibold mb-2">{f.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 px-6 bg-slate-900/50">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-white mb-16">How It Works</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { n: "1", label: "Speak", desc: "You speak in your native language" },
              { n: "2", label: "Recognize", desc: "Whisper AI transcribes your speech" },
              { n: "3", label: "Translate", desc: "GPT-4o translates with emotion" },
              { n: "4", label: "Deliver", desc: "Your cloned voice speaks their language" },
            ].map((step) => (
              <div key={step.n} className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-lg">
                  {step.n}
                </div>
                <h4 className="text-white font-semibold">{step.label}</h4>
                <p className="text-slate-400 text-sm">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 text-center">
        <div className="max-w-2xl mx-auto card">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to Break Language Barriers?</h2>
          <p className="text-slate-400 mb-8">Start your first multilingual meeting in under 60 seconds.</p>
          <Link href="/signup" className="btn-primary text-base px-10 py-3 rounded-xl inline-block">
            Get Started — Free
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-800 py-8 px-6 text-center text-slate-500 text-sm">
        © {new Date().getFullYear()} VoiceTranslate. All rights reserved.
      </footer>
    </div>
  );
}
