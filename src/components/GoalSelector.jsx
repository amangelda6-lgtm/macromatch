import React from "react";
import { dbService } from "../firebase";
import { Award, Flame, Zap, MapPin, Target, Activity, Leaf } from "lucide-react";

export const GOALS = [
  { 
    id: "bulk", 
    label: "Bulk", 
    icon: <Award className="h-4 w-4 shrink-0 text-brand-danger" />, 
    targets: { p: 160, c: 280, f: 70 }
  },
  { 
    id: "cut", 
    label: "Cut", 
    icon: <Flame className="h-4 w-4 shrink-0 text-brand-warning" />, 
    targets: { p: 140, c: 130, f: 45 }
  },
  { 
    id: "performance", 
    label: "Performance", 
    icon: <Zap className="h-4 w-4 shrink-0 text-brand-success" />, 
    targets: { p: 120, c: 320, f: 65 }
  }
];

// Helper to track mouse for spotlight glow
const handleMouseMove = (e) => {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  e.currentTarget.style.setProperty("--mouse-x", `${x}px`);
  e.currentTarget.style.setProperty("--mouse-y", `${y}px`);
};

// Animated Micro Sparkline Component
function MicroSparkline({ points, color }) {
  return (
    <svg className="w-full h-6 overflow-visible mt-2.5 opacity-85" viewBox="0 0 100 20">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeDasharray="200"
        strokeDashoffset="200"
        points={points}
        className="animate-draw"
      />
    </svg>
  );
}

// Card 01: Goal Profile Selector (Apple Glass Style)
export function GoalSelector({ currentUser }) {
  if (!currentUser) return null;

  const handleGoalChange = async (goalId) => {
    const selected = GOALS.find(g => g.id === goalId);
    if (selected) {
      await dbService.updateUser(currentUser.id, {
        goal: goalId,
        targetMacros: selected.targets
      });
    }
  };

  const handleLocationChange = async (e) => {
    const newLocation = `Table ${e.target.value}`;
    await dbService.updateUser(currentUser.id, { location: newLocation });
  };

  const tableNumber = currentUser.location ? parseInt(currentUser.location.replace("Table ", "")) || 1 : 1;

  return (
    <div 
      onMouseMove={handleMouseMove}
      className="apple-glass-card p-8 flex flex-col justify-start gap-8 h-full relative overflow-hidden spotlight-glow transition-all duration-300 hover:scale-[1.01] will-change-transform z-10"
    >
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-6 font-sans">
          <span className="text-xs font-semibold tracking-tight text-brand-primary flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-brand-primary" />
            01 / Goal Profile
          </span>
          
          <div className="relative flex items-center gap-1.5 bg-white/80 border border-slate-200 rounded-full px-3 py-1 font-sans text-xs text-neutral-600 shadow-sm focus-within:border-neutral-400">
            <MapPin className="h-3.5 w-3.5 text-neutral-400" />
            <select 
              value={tableNumber} 
              onChange={handleLocationChange}
              className="appearance-none pr-4 bg-transparent font-semibold focus:outline-none cursor-pointer text-neutral-700"
            >
              {Array.from({ length: 20 }, (_, i) => i + 1).map(num => (
                <option key={num} value={num} className="bg-white text-slate-850">
                  Table {num}
                </option>
              ))}
            </select>
            <span className="absolute right-2 top-2 pointer-events-none text-neutral-405 text-[10px]">▼</span>
          </div>
        </div>

        <h3 className="text-2xl font-bold tracking-tight text-neutral-900 mb-2 font-sans">
          Target Goal
        </h3>
        <p className="text-xs text-neutral-500 leading-relaxed font-sans">
          Calibrate telemetry pathway profiles. Overrides active dietary limits dynamically.
        </p>
      </div>

      {/* iOS Segmented Control Selector */}
      <div className="flex flex-col gap-1.5 bg-neutral-100/70 p-1.5 rounded-2xl border border-neutral-200/50 relative z-10 font-sans mt-auto">
        {GOALS.map((g) => {
          const isActive = currentUser.goal === g.id;
          return (
            <button
              key={g.id}
              onClick={() => handleGoalChange(g.id)}
              className={`flex items-center gap-2.5 w-full px-4 py-2.5 rounded-xl text-left text-sm font-semibold transition-all duration-200 apple-btn-active ${
                isActive 
                  ? "bg-white text-neutral-950 shadow-sm scale-[1.01]"
                  : "text-neutral-500 hover:text-neutral-800 hover:bg-white/50"
              }`}
            >
              {g.icon}
              <span>{g.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Card 02: Macro Tracker Dashboard (Apple Glass Style)
export function MacroTracker({ currentUser }) {
  if (!currentUser) return null;

  const goalImages = {
    bulk: "/grilled_chicken.png",
    cut: "/green_apple.png",
    performance: "/apple_almonds.jpg"
  };
  const activeImage = goalImages[currentUser.goal] || "/apple_almonds.jpg";

  const renderMacroMeter = (label, current, target, fillClass) => {
    const percentage = Math.min(Math.round((current / target) * 100), 100);
    const deficit = Math.max(0, target - current);
    const surplus = current > target ? current - target : 0;

    return (
      <div className="mb-5 last:mb-0 relative z-10 font-sans">
        <div className="flex justify-between items-baseline mb-1.5 text-xs">
          <span className="font-semibold text-neutral-400 uppercase tracking-wider text-[10px]">
            {label}
          </span>
          <div className="flex items-baseline gap-1 font-sans">
            <span className="text-base font-bold text-neutral-800">
              {current}g
            </span>
            <span className="text-[10px] text-neutral-400">
              / {target}g target
            </span>
            {deficit > 0 ? (
              <span className="text-[10px] text-neutral-400 ml-1">
                ({deficit}g short)
              </span>
            ) : surplus > 0 ? (
              <span className="text-[10px] font-bold text-brand-success bg-brand-success/10 px-1.5 py-0.5 rounded-full ml-1 border border-brand-success/20">
                (+{surplus}g surplus)
              </span>
            ) : (
              <span className="text-[10px] text-neutral-550 ml-1 font-semibold">
                (Met)
              </span>
            )}
          </div>
        </div>
        
        {/* Apple Health horizontal track */}
        <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden relative border border-slate-200/20">
          <div 
            className={`h-full rounded-full transition-all duration-500 ${fillClass}`}
            style={{ 
              width: `${percentage}%`
            }}
          />
        </div>
      </div>
    );
  };

  return (
    <div 
      onMouseMove={handleMouseMove}
      className="apple-glass-card p-8 flex flex-col justify-between h-full relative overflow-hidden spotlight-glow transition-all duration-300 hover:scale-[1.01] will-change-transform z-10"
    >
      <div className="flex justify-between items-start gap-4 mb-6 relative z-10 font-sans">
        <div>
          <span className="text-xs font-semibold tracking-tight text-brand-primary flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-brand-primary" />
            02 / Dashboard
          </span>
          <h3 className="text-2xl font-bold tracking-tight text-neutral-900 mt-2">
            Nutritional Budget Tracker
          </h3>
        </div>

        {/* Food Frame placed inline next to title */}
        <div className="w-16 h-16 rounded-2xl overflow-hidden border border-slate-200/50 shrink-0 select-none shadow-sm hover:scale-[1.03] transition-transform duration-300 bg-white/80">
          <img 
            src={activeImage} 
            alt="Target Macro Fuel" 
            loading="lazy" 
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Progress metrics mapped to Apple Health colors */}
      <div className="space-y-1 mb-8 relative z-10">
        {renderMacroMeter("Protein", currentUser.currentMacros.p, currentUser.targetMacros.p, "bg-brand-danger")}
        {renderMacroMeter("Carbohydrates", currentUser.currentMacros.c, currentUser.targetMacros.c, "bg-brand-warning")}
        {renderMacroMeter("Fats", currentUser.currentMacros.f, currentUser.targetMacros.f, "bg-brand-success")}
      </div>

      {/* Sustainability indicators (Sparkline charts using CSS variable stroke binds) */}
      <div className="border-t border-slate-200/60 pt-5 relative z-10 font-sans">
        <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3 flex items-center gap-1.5">
          <Leaf className="h-3.5 w-3.5 text-brand-success" />
          DUOL Sustainability index
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white/60 p-3 rounded-2xl border border-slate-200/60 flex flex-col justify-between shadow-sm">
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">Waste Avoided</span>
              <span className="text-xs font-bold text-slate-800 mt-0.5">850g</span>
            </div>
            <MicroSparkline points="0,15 16,12 32,16 48,8 64,11 80,6 100,9" color="var(--color-brand-danger)" />
          </div>
          
          <div className="bg-white/60 p-3 rounded-2xl border border-slate-200/60 flex flex-col justify-between shadow-sm">
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">CO₂ Offset</span>
              <span className="text-xs font-bold text-brand-success mt-0.5">2.2 kg</span>
            </div>
            <MicroSparkline points="0,17 16,14 32,15 48,9 64,12 80,8 100,4" color="var(--color-brand-success)" />
          </div>
          
          <div className="bg-white/60 p-3 rounded-2xl border border-slate-200/60 flex flex-col justify-between shadow-sm">
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider block">Shared Value</span>
              <span className="text-xs font-bold text-slate-800 mt-0.5">$8.40</span>
            </div>
            <MicroSparkline points="0,19 16,17 32,18 48,14 64,16 80,12 100,13" color="var(--color-brand-primary)" />
          </div>
        </div>
      </div>
    </div>
  );
}
