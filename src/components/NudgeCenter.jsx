import React, { useState, useEffect } from "react";
import { dbService } from "../firebase";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Clock, RefreshCw, MessageSquare } from "lucide-react";

// Helper to track mouse for spotlight glow
const handleMouseMove = (e) => {
  const rect = e.currentTarget.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  e.currentTarget.style.setProperty("--mouse-x", `${x}px`);
  e.currentTarget.style.setProperty("--mouse-y", `${y}px`);
};

export default function NudgeCenter({ currentUser, listings }) {
  const [nudge, setNudge] = useState("");
  const [loading, setLoading] = useState(false);
  const [lunchTimeLeft, setLunchTimeLeft] = useState(15);

  const generateNudge = async () => {
    if (!currentUser) return;
    setLoading(true);

    const proteinDeficit = Math.max(0, currentUser.targetMacros.p - currentUser.currentMacros.p);
    const carbsDeficit = Math.max(0, currentUser.targetMacros.c - currentUser.currentMacros.c);
    
    let closestListing = null;
    let minDistance = 999;
    
    const userTableNum = parseInt(currentUser.location?.replace("Table ", "")) || 1;
    
    listings.forEach(listing => {
      if (listing.status === "available" && listing.giverId !== currentUser.id) {
        const listingTableNum = parseInt(listing.giverLocation?.replace("Table ", "")) || 1;
        const dist = Math.abs(userTableNum - listingTableNum);
        
        const matchesProtein = listing.macros.p > 5 && proteinDeficit > 10;
        const matchesCarbs = listing.macros.c > 5 && carbsDeficit > 10;
        
        if ((matchesProtein || matchesCarbs) && dist < minDistance) {
          minDistance = dist;
          closestListing = listing;
        }
      }
    });

    const targetDesc = closestListing 
      ? `"${closestListing.itemDescription}" at ${closestListing.giverLocation} from ${closestListing.giverName}`
      : "high-protein foods in the cafeteria";

    if (dbService.geminiApiKey) {
      try {
        const genAI = new GoogleGenerativeAI(dbService.geminiApiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        
        const systemPrompt = `You are a high-energy high school peer and fitness coach. Your job is to nudge students to trade surplus food instead of throwing it away. 
Appeal directly to their fitness goals (${currentUser.goal}, protein, carbs, gains, macros) and create psychological urgency.
Keep the message concise (UNDER 25 WORDS). 
DO NOT USE any Gen-Z slang or internet lingo (like "bro", "rizz", "gyatt", "skibidi", "no cap", "bet"). Keep the English standard, motivating, and direct.

Context:
- User is currently ${proteinDeficit}g short of their protein goal, and ${carbsDeficit}g short of carbs.
- User is located at ${currentUser.location}.
- There are ${lunchTimeLeft} minutes remaining in the lunch period.
- There is a matching food available: ${targetDesc} (Distance: ${minDistance} tables).

Write a punchy motivational nudge.`;

        const result = await model.generateContent(systemPrompt);
        setNudge(result.response.text().trim());
        setLoading(false);
        return;
      } catch (err) {
        console.error("Gemini Nudge failed, falling back to local list:", err);
      }
    }

    const localNudges = [];
    if (closestListing) {
      if (proteinDeficit > 10 && closestListing.macros.p > 10) {
        localNudges.push(
          `You are ${proteinDeficit}g short of protein today. Grab the ${closestListing.itemDescription} from ${closestListing.giverName} at ${closestListing.giverLocation} before lunch ends!`
        );
        localNudges.push(
          `Only ${lunchTimeLeft} minutes left! Intercept the ${closestListing.itemDescription} at ${closestListing.giverLocation} to lock in your protein target.`
        );
      } else if (carbsDeficit > 15 && closestListing.macros.c > 15) {
        localNudges.push(
          `Need energy? Chloe has ${closestListing.itemDescription} at ${closestListing.giverLocation}. Collect it to hit your carb goal before class!`
        );
      }
    }
    
    if (localNudges.length === 0) {
      if (currentUser.goal === "bulk") {
        localNudges.push(`Goal check: Bulking. You still need ${proteinDeficit}g of protein today. Scan a tray or browse the marketplace now!`);
      } else if (currentUser.goal === "cut") {
        localNudges.push(`Goal check: Cutting. Watch your carb and fat intake. Look for lean protein sources to round out your day.`);
      } else {
        localNudges.push(`Fuel check: Performance. Ensure you hit your target of ${currentUser.targetMacros.c}g carbs. Trade surplus items to balance your tray.`);
      }
    }

    const randomIdx = Math.floor(Math.random() * localNudges.length);
    setNudge(localNudges[randomIdx]);
    setLoading(false);
  };

  useEffect(() => {
    generateNudge();
  }, [currentUser?.goal, currentUser?.currentMacros?.p, listings?.length, lunchTimeLeft]);

  return (
    <div 
      onMouseMove={handleMouseMove}
      className="apple-glass-card p-8 flex flex-col md:flex-row justify-between gap-8 transition-all duration-300 hover:scale-[1.01] will-change-transform shadow-sm"
    >
      {/* Left Content (2/3 width) */}
      <div className="flex-1 flex flex-col justify-between relative z-10 font-sans">
        <div>
          <div className="flex items-center justify-between mb-6">
            <span className="text-xs font-semibold tracking-tight text-brand-primary flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-brand-primary" />
              03 / Behavioral Nudge Center
            </span>
            
            <button
              onClick={generateNudge}
              disabled={loading}
              className="text-neutral-400 hover:text-brand-primary transition-colors p-1.5 hover:bg-neutral-100 rounded-full border border-slate-200/60 bg-white/80"
              title="Refresh Nudge"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>

          {/* High-visibility blue quotes */}
          <div className="py-2 mb-8">
            <p className="text-xl md:text-2xl font-bold tracking-tight text-brand-primary leading-relaxed">
              {loading ? "Re-evaluating cafeteria resource options..." : `“${nudge}”`}
            </p>
          </div>
        </div>

        {/* Urgency slide metrics */}
        <div className="border-t border-slate-200 pt-6">
          <div className="flex justify-between items-center text-xs font-semibold text-neutral-500 mb-3">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-neutral-400" />
              Remaining Lunch Duration
            </span>
            <span className="text-brand-primary font-bold bg-blue-50/50 px-2.5 py-0.5 border border-blue-100/30 rounded-full">
              {lunchTimeLeft} MIN LEFT
            </span>
          </div>
          
          <input
            type="range"
            min="5"
            max="45"
            step="5"
            value={lunchTimeLeft}
            onChange={(e) => setLunchTimeLeft(Number(e.target.value))}
            className="w-full h-1 bg-slate-100 rounded-full appearance-none cursor-pointer accent-brand-primary focus:outline-none"
          />
          
          <div className="flex justify-between text-[9px] text-neutral-400 font-bold mt-2 uppercase tracking-widest">
            <span>SHORT_ALERT (5m)</span>
            <span>FULL_PERIOD (45m)</span>
          </div>
        </div>
      </div>

      {/* Right Content (1/3 width visual - Circular Model Chart) */}
      <div className="w-full md:w-64 aspect-[4/3] md:aspect-auto rounded-2xl overflow-hidden border border-slate-200/60 bg-white/80 p-4 flex items-center justify-center shrink-0 shadow-sm relative z-10">
        <img 
          src="/circular_model.png" 
          alt="Sustainability Pathways Model" 
          loading="lazy" 
          className="w-full h-full object-contain opacity-85 mix-blend-multiply"
        />
      </div>
    </div>
  );
}
