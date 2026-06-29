import React, { useState } from "react";
import { dbService } from "../firebase";
import { Settings, Check, Zap, Server, Key, Eye, EyeOff } from "lucide-react";
import { LiquidButton } from "./ui/liquid-glass-button";

export default function DevPanel({ currentUser }) {
  const [isOpen, setIsOpen] = useState(false);
  const [useFB, setUseFB] = useState(dbService.useFirebase);
  const [geminiKey, setGeminiKey] = useState(dbService.geminiApiKey);
  const [showKey, setShowKey] = useState(false);
  const [fbConfigStr, setFbConfigStr] = useState(
    dbService.firebaseConfig ? JSON.stringify(dbService.firebaseConfig, null, 2) : ""
  );
  const [statusMsg, setStatusMsg] = useState("");

  const handleSave = () => {
    let parsedConfig = null;
    if (useFB) {
      if (!fbConfigStr.trim()) {
        setStatusMsg("Error: Firebase Config JSON is required to enable Firebase.");
        return;
      }
      try {
        parsedConfig = JSON.parse(fbConfigStr);
      } catch (err) {
        setStatusMsg("Error: Invalid JSON format for Firebase Config.");
        return;
      }
    }

    try {
      dbService.saveConfig(parsedConfig, useFB, geminiKey);
      setStatusMsg("Settings saved. Page reloading...");
    } catch (err) {
      setStatusMsg("Failed: " + err.message);
    }
  };

  const handleSeed = async () => {
    setStatusMsg("Seeding data...");
    try {
      if (dbService.useFirebase) {
        await dbService.seedFirebase();
        setStatusMsg("Firebase seeded!");
      } else {
        localStorage.removeItem("macromatch_users");
        localStorage.removeItem("macromatch_listings");
        dbService.initializeMockDatabase();
        setStatusMsg("Mock data reset!");
        setTimeout(() => window.location.reload(), 1000);
      }
    } catch (err) {
      setStatusMsg("Failed: " + err.message);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-primary text-white border border-brand-primary/30 shadow-lg hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
        title="Developer Panel"
      >
        <Settings className={`h-5 w-5 ${isOpen ? "rotate-90" : ""} transition-transform duration-300`} />
      </button>

      {isOpen && (
        <div className="absolute bottom-16 right-0 w-80 apple-glass-card p-6 shadow-2xl text-slate-700 font-sans">
          <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3 font-sans">
            <h3 className="font-bold text-sm flex items-center gap-2 text-brand-primary uppercase italic">
              <Zap className="h-4.5 w-4.5 text-brand-primary" />
              SYS.SETTINGS
            </h3>
            <span className={`px-2.5 py-0.5 text-[8px] font-bold uppercase tracking-wider flex items-center gap-1 border rounded-full ${
              dbService.useFirebase 
                ? "bg-brand-primary text-white border-brand-primary/30" 
                : "bg-slate-100 text-slate-400 border-slate-200"
            }`}>
              <Server className="h-3 w-3" />
              {dbService.useFirebase ? "Cloud" : "Mock"}
            </span>
          </div>

          {/* Gemini API Key */}
          <div className="mb-5 font-sans">
            <label className="block text-[8px] font-bold uppercase tracking-widest text-slate-400 mb-1.5 flex items-center gap-1">
              <Key className="h-3.5 w-3.5 text-slate-400" />
              Gemini API Key
            </label>
            <div className="relative">
              <input
                type={showKey ? "text" : "password"}
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
                placeholder="Enter Gemini API Key"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-300 focus:border-brand-primary focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-2 text-slate-400 hover:text-slate-600"
              >
                {showKey ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
            </div>
          </div>

          {/* Database Toggle */}
          <div className="mb-5">
            <label className="flex items-center gap-2.5 text-xs font-bold uppercase text-slate-500 cursor-pointer font-sans">
              <input
                type="checkbox"
                checked={useFB}
                onChange={(e) => setUseFB(e.target.checked)}
                className="h-4 w-4 rounded border-slate-200 bg-slate-50 text-brand-primary focus:ring-brand-primary focus:ring-offset-white"
              />
              Connect Firebase Cloud
            </label>
          </div>

          {/* Firebase Config JSON */}
          {useFB && (
            <div className="mb-5 font-sans">
              <label className="block text-[8px] font-bold uppercase tracking-widest text-slate-400 mb-1.5">
                Firebase Web Config JSON
              </label>
              <textarea
                value={fbConfigStr}
                onChange={(e) => setFbConfigStr(e.target.value)}
                placeholder={`{\n  "apiKey": "...",\n  "authDomain": "..."\n}`}
                rows={3}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 font-mono text-[9px] text-slate-600 placeholder:text-slate-300 focus:border-brand-primary focus:outline-none"
              />
            </div>
          )}

          {/* Status Message */}
          {statusMsg && (
            <div className={`mb-5 rounded-xl p-3 text-[10px] font-sans ${
              statusMsg.startsWith("Error") || statusMsg.startsWith("Failed")
                ? "bg-rose-50 text-rose-600 border border-rose-200" 
                : "bg-slate-50 text-slate-400 border border-slate-200"
            }`}>
              {statusMsg}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 border-t border-slate-100 pt-4 font-sans">
            <LiquidButton
              onClick={handleSave}
              className="flex-1 flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-black uppercase transition-all bg-brand-primary text-white hover:bg-brand-primary/95 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              Save
            </LiquidButton>
            <button
              onClick={handleSeed}
              className="rounded-xl py-2 px-3 text-xs font-semibold uppercase transition border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer shadow-sm"
            >
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
