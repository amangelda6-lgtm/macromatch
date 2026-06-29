import React, { useState, useEffect } from "react";
import { dbService } from "./firebase";
import { GoalSelector, MacroTracker } from "./components/GoalSelector";
import TrayScanner from "./components/TrayScanner";
import MacroMatchRouter from "./components/MacroMatchRouter";
import NudgeCenter from "./components/NudgeCenter";
import DevPanel from "./components/DevPanel";
import ScrollParallax from "./components/ScrollParallax";
import { ContainerScroll } from "./components/ui/container-scroll-animation";
import { Shuffle, LogOut, ArrowRight, LayoutDashboard, Home } from "lucide-react";

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(window.location.hash === "#goal" ? "goal" : "home");

  // Sync clientside hash routing
  useEffect(() => {
    const handleHashChange = () => {
      setPage(window.location.hash === "#goal" ? "goal" : "home");
      // Scroll to top on page navigation
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  // Initialize Anonymous Session
  useEffect(() => {
    async function initAuth() {
      try {
        const user = await dbService.signIn();
        setCurrentUser(user);
      } catch (err) {
        console.error("Auth initialization failed:", err);
      } finally {
        setLoading(false);
      }
    }
    initAuth();
  }, []);

  // Listen to Users list in real time
  useEffect(() => {
    if (!currentUser) return;
    
    const unsubscribe = dbService.subscribeUsers((allUsers) => {
      setUsers(allUsers);
      
      const updatedMe = allUsers.find(u => u.id === currentUser.id);
      if (updatedMe) {
        setCurrentUser(updatedMe);
      }
    });

    return () => unsubscribe && unsubscribe();
  }, [currentUser?.id]);

  // Listen to Listings list in real time
  useEffect(() => {
    if (!currentUser) return;
    
    const unsubscribe = dbService.subscribeListings((allListings) => {
      setListings(allListings);
    });

    return () => unsubscribe && unsubscribe();
  }, [currentUser?.id]);

  // Apple-Style Bento Skeleton Loader (WCAG AA Contrast Compliant & Visual-Safe)
  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f5f7] px-6 py-8 space-y-6 max-w-6xl w-full mx-auto flex flex-col justify-start">
        {/* Navbar skeleton */}
        <div className="h-16 bg-white/72 border border-slate-200/50 rounded-full animate-pulse flex items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 bg-slate-200 rounded-md" />
            <div className="h-4 w-24 bg-slate-200 rounded-md" />
          </div>
          <div className="flex gap-3">
            <div className="h-8 w-16 bg-slate-200 rounded-full" />
            <div className="h-8 w-24 bg-slate-200 rounded-full" />
          </div>
        </div>
        
        {/* Hero title skeleton */}
        <div className="space-y-4 max-w-xl py-6">
          <div className="h-12 bg-white/72 border border-slate-200/55 rounded-2xl w-3/4 animate-pulse" />
          <div className="h-6 bg-white/72 border border-slate-200/55 rounded-xl w-1/2 animate-pulse" />
          <div className="h-16 bg-white/72 border border-slate-200/55 rounded-2xl w-full animate-pulse" />
        </div>

        {/* Bento dashboard skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-72 bg-white/72 border border-slate-200/55 rounded-3xl animate-pulse" />
          <div className="h-72 bg-white/72 border border-slate-200/55 rounded-3xl animate-pulse md:col-span-2" />
        </div>
      </div>
    );
  }

  const marqueeText = "MARKET OPERATIONAL // SYS.STATUS: ENGAGED // RECENT ARBITRAGE: TABLE 4 TRANSFERRED +25G PROTEIN TO TABLE 2 // TOTAL WASTE DIVERTED TODAY: 18.4 KG // GAINS LOCKED IN // ";

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-neutral-800 antialiased font-sans flex flex-col">
      
      {/* Telemetry Navbar */}
      <header className="border-b border-slate-200/60 bg-white/72 backdrop-blur-md sticky top-0 z-40 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shuffle className="h-4.5 w-4.5 text-brand-primary" />
            <a href="#" className="font-sans font-bold text-lg tracking-tight text-neutral-900">
              macromatch
            </a>
          </div>

          <div className="flex items-center gap-4">
            {/* Nav Switch Links */}
            <nav className="flex items-center gap-2 border-r border-slate-200/80 pr-4">
              <a 
                href="#" 
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all apple-btn-active ${
                  page === "home" 
                    ? "bg-brand-primary text-white" 
                    : "text-neutral-500 hover:text-neutral-850 hover:bg-neutral-100/65"
                }`}
              >
                <Home className="h-3.5 w-3.5" />
                Home
              </a>
              <a 
                href="#goal" 
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all apple-btn-active ${
                  page === "goal" 
                    ? "bg-brand-primary text-white" 
                    : "text-neutral-500 hover:text-neutral-850 hover:bg-neutral-100/65"
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
              </a>
            </nav>

            {/* Profile Pill */}
            <div className="flex items-center gap-2 bg-white/80 border border-slate-200 rounded-full px-3.5 py-1.5 text-xs text-neutral-700 shadow-sm font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-primary animate-pulse"></span>
              <span>{currentUser?.name}</span>
            </div>
            
            <button 
              onClick={() => dbService.logout()}
              className="text-neutral-400 hover:text-brand-primary p-1.5 rounded-full transition-colors hover:bg-neutral-100/60"
              title="Reset Profile"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Understated Gray/Blue Scrolling Ticker */}
      <div className="w-full bg-[#f5f5f7]/80 backdrop-blur-md text-[#515154] overflow-hidden whitespace-nowrap py-1.5 font-mono text-[10px] tracking-wider uppercase border-b border-slate-200/50 select-none flex">
        <div className="animate-marquee whitespace-nowrap flex shrink-0 gap-4">
          <span>{marqueeText}{marqueeText}</span>
          <span>{marqueeText}{marqueeText}</span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 w-full">
        {page === "home" ? (
          /* HOME PAGE: Environmental Scroll-Driven Parallax and Container Scroll */
          <ScrollParallax>
            <ContainerScroll
              titleComponent={
                <div className="max-w-3xl mx-auto space-y-6">
                  <h2 className="text-4xl md:text-5xl lg:text-7xl font-bold tracking-tight text-neutral-900 leading-[1.08]">
                    MacroMatch. <br />
                    <span className="text-2xl md:text-4xl lg:text-5xl font-semibold text-neutral-500 block mt-2">
                      Zero waste, optimized gains.
                    </span>
                  </h2>
                  <p className="text-sm md:text-base text-neutral-500 leading-relaxed max-w-xl mx-auto font-sans font-medium">
                    Swap surplus lunch components with peers instantly to hit your exact dietary targets. Zero friction resource routing for high school athletes.
                  </p>
                  
                  {/* Enter Dashboard CTA in header */}
                  <div className="flex justify-center pt-2">
                    <a 
                      href="#goal"
                      className="inline-flex items-center gap-2 bg-brand-primary text-white font-bold text-sm px-6 py-3 rounded-full shadow-md hover:bg-brand-primary/90 hover:scale-105 active:scale-95 transition-all cursor-pointer font-sans apple-btn-active"
                    >
                      Enter Goal Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              }
            >
              {/* Inner content card: Premium camera preview mockup */}
              <div className="w-full h-full relative group">
                <img 
                  src="/students_lunch.jpg" 
                  alt="High school students swapping organic lunches" 
                  className="w-full h-full object-cover brightness-95 contrast-105"
                />
                <div className="absolute top-6 left-6 bg-white/95 backdrop-blur-md px-3.5 py-1.5 rounded-full font-mono text-[9px] tracking-widest text-brand-primary uppercase border border-slate-200/50 shadow-sm font-bold">
                  LIVE_CAM // FEED_01
                </div>
              </div>
            </ContainerScroll>

            {/* Footer inside Parallax Canvas */}
            <footer className="w-full py-6 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-400 tracking-widest uppercase gap-4 font-mono font-bold max-w-5xl mx-auto">
              <span>© 2026 MacroMatch Engine // Algorithmic Resource Routing</span>
              <span>Powered by Gemini 3.5 & Antigravity</span>
            </footer>
          </ScrollParallax>
        ) : (
          /* GOAL PAGE: Focused, Fast workspace containing all telemetry grids */
          <div className="max-w-6xl w-full mx-auto px-6 py-12 md:py-16 space-y-12">
            
            {/* Header Dashboard panel */}
            <div className="apple-glass-card p-6 flex justify-between items-center shadow-sm relative z-10">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900 flex items-center gap-2">
                  <LayoutDashboard className="h-5 w-5 text-brand-primary" />
                  Dashboard Workspace
                </h2>
                <p className="text-xs text-neutral-500 mt-1">Manage active targets, scan tray components, and trade in the marketplace</p>
              </div>
              <a 
                href="#"
                className="text-xs font-semibold text-brand-primary hover:underline"
              >
                ← Back to Home
              </a>
            </div>

            {/* Bento Grid: GoalSelector, MacroTracker and NudgeCenter */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-1">
                <GoalSelector currentUser={currentUser} />
              </div>
              <div className="md:col-span-2">
                <MacroTracker currentUser={currentUser} />
              </div>
              <div className="md:col-span-3">
                <NudgeCenter currentUser={currentUser} listings={listings} />
              </div>
            </section>

            {/* Action Grid: Scanner and Match Router */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-slate-200 pt-12">
              <div className="space-y-2">
                <TrayScanner currentUser={currentUser} />
              </div>
              <div className="space-y-2">
                <MacroMatchRouter listings={listings} users={users} currentUser={currentUser} />
              </div>
            </section>

            {/* Footer */}
            <footer className="w-full py-6 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-400 tracking-widest uppercase gap-4 font-mono font-bold">
              <span>© 2026 MacroMatch Engine // Algorithmic Resource Routing</span>
              <span>Powered by Gemini 3.5 & Antigravity</span>
            </footer>
          </div>
        )}
      </main>

      {/* Developer floating adjustments */}
      <DevPanel currentUser={currentUser} />
    </div>
  );
}
