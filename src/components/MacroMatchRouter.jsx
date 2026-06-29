import React, { useState } from "react";
import { dbService } from "../firebase";
import { ArrowRight, MapPin, Shuffle, CheckCircle, XCircle, Trophy, Sparkles } from "lucide-react";
import { LiquidButton } from "./ui/liquid-glass-button";

export default function MacroMatchRouter({ listings, users, currentUser }) {
  const [macroVision, setMacroVision] = useState(false);

  if (!currentUser) return null;

  const getTableNum = (loc) => {
    if (!loc) return 1;
    return parseInt(loc.replace("Table ", "")) || 1;
  };

  const userTable = getTableNum(currentUser.location);

  const userDeficit = {
    p: Math.max(0, currentUser.targetMacros.p - currentUser.currentMacros.p),
    c: Math.max(0, currentUser.targetMacros.c - currentUser.currentMacros.c),
    f: Math.max(0, currentUser.targetMacros.f - currentUser.currentMacros.f)
  };

  const calculateMatch = (listing) => {
    if (listing.giverId === currentUser.id) return { score: -100, reason: "Your listing" };

    const { p, c, f } = listing.macros;
    let score = 0;
    let matchedNutrients = [];

    if (currentUser.goal === "bulk") {
      if (p > 0 && userDeficit.p > 0) {
        score += Math.min(p, userDeficit.p) * 3;
        matchedNutrients.push("Protein");
      }
      if (c > 0 && userDeficit.c > 0) {
        score += Math.min(c, userDeficit.c) * 1.5;
        matchedNutrients.push("Carbs");
      }
    } else if (currentUser.goal === "cut") {
      if (p > 0 && userDeficit.p > 0) {
        score += Math.min(p, userDeficit.p) * 4;
        matchedNutrients.push("Protein");
      }
      if (c > 0) score -= c * 0.5;
      if (f > 0) score -= f * 1.5;
    } else {
      if (c > 0 && userDeficit.c > 0) {
        score += Math.min(c, userDeficit.c) * 3;
        matchedNutrients.push("Carbs");
      }
      if (p > 0 && userDeficit.p > 0) {
        score += Math.min(p, userDeficit.p) * 2;
        matchedNutrients.push("Protein");
      }
    }

    const giverTable = getTableNum(listing.giverLocation);
    const distance = Math.abs(userTable - giverTable);
    score -= distance * 0.8;

    return {
      score,
      distance,
      matchedNutrients,
      isCompatible: score > 0 && matchedNutrients.length > 0
    };
  };

  const handleClaim = async (listing) => {
    await dbService.updateListing(listing.id, {
      status: "matched",
      receiverId: currentUser.id,
      receiverName: currentUser.name
    });
  };

  const handleCancel = async (listing) => {
    await dbService.updateListing(listing.id, {
      status: "available",
      receiverId: null,
      receiverName: null
    });
  };

  const handleComplete = async (listing) => {
    await dbService.updateListing(listing.id, { status: "completed" });
    
    const receiver = users.find(u => u.id === listing.receiverId);
    if (receiver) {
      const newP = receiver.currentMacros.p + listing.macros.p;
      const newC = receiver.currentMacros.c + listing.macros.c;
      const newF = receiver.currentMacros.f + listing.macros.f;
      await dbService.updateUser(receiver.id, {
        currentMacros: { p: newP, c: newC, f: newF }
      });
    }
  };

  const availableListings = listings.filter(l => l.status === "available");
  
  const activeTrades = listings.filter(l => 
    l.status === "matched" && 
    (l.giverId === currentUser.id || l.receiverId === currentUser.id)
  );

  const completedTrades = listings.filter(l => 
    l.status === "completed" && 
    (l.giverId === currentUser.id || l.receiverId === currentUser.id)
  );

  const scoredListings = availableListings.map(listing => {
    const match = calculateMatch(listing);
    return { ...listing, match };
  }).sort((a, b) => b.match.score - a.match.score);

  const getVisionClass = (macros) => {
    if (!macroVision) return "";
    const { p, c, f } = macros;
    if (p >= c && p >= f) return "vision-protein";
    if (c >= p && c >= f) return "vision-carbs";
    return "vision-fats";
  };

  return (
    <div className="space-y-6">
      
      {/* 1. Active Navigation (Light Blue glass handshakes block) */}
      {activeTrades.length > 0 && (
        <div className="rounded-3xl border border-blue-200 bg-[#e0f2fe]/45 text-blue-900 p-6 shadow-sm match-glow-neutral">
          <h3 className="font-sans font-bold text-lg flex items-center gap-2 mb-3 text-blue-900">
            <Shuffle className="h-5 w-5 text-brand-primary animate-spin" />
            Active Route Details
          </h3>
          
          <div className="space-y-4">
            {activeTrades.map(trade => {
              const isGiver = trade.giverId === currentUser.id;
              const otherPerson = isGiver ? trade.receiverName || "Another Student" : trade.giverName;

              return (
                <div key={trade.id} className="rounded-2xl bg-white p-4 border border-slate-200/60 shadow-sm">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[9px] uppercase font-sans font-bold tracking-widest text-brand-primary bg-blue-50 px-2.5 py-0.5 border border-blue-100/50 rounded-full">
                      {isGiver ? "Giver Route" : "Receiver Route"}
                    </span>
                    <span className="text-xs text-slate-400 font-sans">
                      Distance: {Math.abs(getTableNum(trade.giverLocation) - getTableNum(currentUser.location))} tables
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-600 mb-4 leading-relaxed font-sans">
                    {isGiver ? (
                      <span>Please stay at <strong className="text-slate-800 font-bold">{currentUser.location}</strong>. <strong>{otherPerson}</strong> is on the way to pick up your <strong>{trade.itemDescription}</strong>.</span>
                    ) : (
                      <span>Head over to <strong className="text-slate-800 font-bold">{trade.giverLocation}</strong> to collect your <strong>{trade.itemDescription}</strong> from <strong>{otherPerson}</strong>.</span>
                    )}
                  </p>

                  <div className="flex gap-4 text-xs font-bold bg-slate-50 p-2.5 border border-slate-200/80 mb-4 text-slate-500 font-sans">
                    <span>Macro Payload:</span>
                    <span className="text-brand-danger">+{trade.macros.p}g P</span>
                    <span className="text-brand-secondary">+{trade.macros.c}g C</span>
                  </div>

                  <div className="flex gap-2">
                    <LiquidButton
                      onClick={() => handleComplete(trade)}
                      className="flex-1 text-white font-bold py-2.5 text-xs flex items-center justify-center gap-1.5 cursor-pointer bg-brand-primary hover:bg-brand-primary/95 rounded-xl"
                    >
                      <CheckCircle className="h-4 w-4" />
                      Handshake Complete
                    </LiquidButton>
                    <button
                      onClick={() => handleCancel(trade)}
                      className="rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-800 px-3.5 py-2.5 text-xs flex items-center justify-center transition shadow-sm active:scale-95 cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Public Router Listings */}
      <div className="apple-glass-card p-6 shadow-xl transition-all duration-300 hover:scale-[1.01] will-change-transform">
        <div className="mb-6 flex items-start justify-between gap-4 font-sans">
          <div>
            <span className="text-xs font-semibold tracking-tight text-brand-primary flex items-center gap-1.5 font-sans">
              <Shuffle className="h-3.5 w-3.5 text-brand-primary" />
              05 / Match Router
            </span>
            <h3 className="text-2xl font-bold tracking-tight text-neutral-900 mt-2">
              Available Cafeteria Trades
            </h3>
          </div>

          <button 
            onClick={() => setMacroVision(!macroVision)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-full flex items-center gap-1.5 transition shadow-sm cursor-pointer border ${
              macroVision 
                ? "bg-brand-primary text-white border-brand-primary" 
                : "bg-slate-50 text-slate-500 border-slate-200 hover:text-slate-800"
            }`}
          >
            <Sparkles className={`h-3.5 w-3.5 ${macroVision ? "text-white fill-white" : "text-slate-400"}`} />
            <span>Macro Vision</span>
          </button>
        </div>

        {scoredListings.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 bg-slate-50 border border-slate-200/50 rounded-2xl text-slate-400">
            <Shuffle className="h-7 w-7 mb-2 text-slate-300" />
            <p className="text-xs font-semibold text-slate-500">No active ingredients posted</p>
            <p className="text-[10px] text-slate-400 mt-0.5">Use the Tray Scanner to list food</p>
          </div>
        ) : (
          <div className="space-y-4">
            {scoredListings.map(listing => {
              const { isCompatible, matchedNutrients } = listing.match;
              const isUserListing = listing.giverId === currentUser.id;
              const visionGlow = getVisionClass(listing.macros);

              return (
                <div 
                  key={listing.id} 
                  className={`rounded-2xl p-4 transition-all duration-300 border bg-slate-50/50 ${
                    visionGlow ? visionGlow : (
                      isCompatible 
                        ? "border-brand-primary/30 shadow-sm" 
                        : "border-slate-200/80"
                    )
                  }`}
                >
                  <div className="flex justify-between items-start mb-2 font-sans">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">{listing.itemDescription}</h4>
                      <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 font-medium tracking-wide">
                        <MapPin className="h-3 w-3 text-brand-primary" />
                        {listing.giverLocation} • By {listing.giverName}
                      </p>
                    </div>

                    <div className="text-right">
                      {isCompatible && (
                        <span className="text-[9px] font-bold text-[#15803d] bg-[#f0fdf4] px-2.5 py-0.5 border border-[#bbf7d0] rounded-full block mb-1">
                          Refuels: {matchedNutrients.join(" & ")}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400 font-medium">
                        {Math.abs(getTableNum(listing.giverLocation) - userTable)} tables away
                      </span>
                    </div>
                  </div>

                  {/* Clean macro tags */}
                  <div className="flex gap-3 text-xs font-bold mt-3 mb-4 text-slate-500 bg-white px-3 py-1.5 rounded-full border border-slate-200 w-fit">
                    <span className={macroVision ? "text-brand-primary" : ""}>P: {listing.macros.p}g</span>
                    <span className={macroVision ? "text-brand-secondary" : ""}>C: {listing.macros.c}g</span>
                    <span className={macroVision ? "text-brand-success" : ""}>F: {listing.macros.f}g</span>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-200/60 pt-3">
                    <span className="text-[9px] uppercase font-bold tracking-widest text-slate-400">
                      {listing.status}
                    </span>
                    
                    {isUserListing ? (
                      <span className="text-xs font-sans text-slate-400 font-semibold px-3 py-1 bg-white border border-slate-200 rounded-full">
                        My Listing
                      </span>
                    ) : (
                      <LiquidButton
                        onClick={() => handleClaim(listing)}
                        className="py-1.5 px-4 text-xs font-bold text-white bg-brand-primary hover:bg-brand-primary/95 rounded-xl transition flex items-center gap-1 cursor-pointer"
                      >
                        Claim Swap
                        <ArrowRight className="h-3 w-3" />
                      </LiquidButton>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Completed Swaps */}
      {completedTrades.length > 0 && (
        <div className="apple-glass-card p-6 shadow-xl transition-all duration-300 hover:scale-[1.01] will-change-transform">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1.5 font-sans">
            <Trophy className="h-4 w-4 text-slate-400" />
            06 // Completed Trades Log
          </h3>
          <div className="space-y-2">
            {completedTrades.map(trade => {
              const isGiver = trade.giverId === currentUser.id;
              const partner = isGiver ? trade.receiverName : trade.giverName;
              return (
                <div key={trade.id} className="flex justify-between items-center bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs shadow-sm font-sans">
                  <div>
                    <span className="font-bold text-slate-700">{trade.itemDescription}</span>
                    <p className="text-[9px] text-slate-400 mt-0.5">
                      {isGiver ? `Handed over to ${partner}` : `Collected from ${partner}`}
                    </p>
                  </div>
                  <span className="font-bold text-[#1b4332] bg-[#d8f3dc] px-2.5 py-0.5 border border-[#b7e4c7] rounded-full">
                    +{trade.macros.p}g P
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
