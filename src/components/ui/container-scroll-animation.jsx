import React, { useRef, useEffect } from "react";

export function ContainerScroll({ titleComponent, children }) {
  const containerRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current || !cardRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      
      // Calculate progress of container scrolling through viewport
      const start = windowHeight;
      const end = 0;
      const totalDist = start - end;
      const progress = Math.max(0, Math.min(1, (start - rect.top) / totalDist));
      
      window.requestAnimationFrame(() => {
        // Card transitions from tilted to flat as it enters
        const rotation = 15 - progress * 15;
        const scale = 0.85 + progress * 0.15;
        const translateY = (1 - progress) * -30;
        
        if (cardRef.current) {
          cardRef.current.style.transform = `rotateX(${rotation}deg) scale(${scale}) translateY(${translateY}px)`;
        }
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll(); // Initial position check
    
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div 
      ref={containerRef}
      className="flex flex-col items-center justify-center relative w-full pt-12 pb-24 px-4"
      style={{ perspective: "1000px" }}
    >
      {/* Title section */}
      <div className="w-full text-center mb-12 relative z-10">
        {titleComponent}
      </div>

      {/* 3D Tilt Card Container */}
      <div
        ref={cardRef}
        className="w-full max-w-5xl aspect-[16/10] rounded-[30px] border border-slate-200/50 bg-white/70 backdrop-blur-md p-4 shadow-2xl transition-transform duration-100 ease-out"
        style={{
          transform: "rotateX(15deg) scale(0.85) translateY(-30px)",
          transformStyle: "preserve-3d",
          willChange: "transform"
        }}
      >
        <div className="w-full h-full rounded-[24px] overflow-hidden bg-slate-100 relative border border-slate-200/30">
          {children}
        </div>
      </div>
    </div>
  );
}
