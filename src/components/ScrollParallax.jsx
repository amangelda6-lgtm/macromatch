import React, { useRef, useEffect } from "react";

export default function ScrollParallax({ children }) {
  const textRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      
      // Calculate shifts
      const textTranslateY = -y * 0.55;
      const textScale = Math.max(0.6, 1.8 - y * 0.002);
      const textOpacity = Math.max(0, 1 - y * 0.0035);

      window.requestAnimationFrame(() => {
        if (textRef.current) {
          textRef.current.style.transform = `translateY(${textTranslateY}px) scale(${textScale})`;
          textRef.current.style.opacity = textOpacity.toString();
        }
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll(); // Initial check
    
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="relative w-full">
      {/* Parallax Hero Viewport (h-screen minus navbar) using dvh */}
      <div className="relative h-[calc(100dvh-68px)] w-full overflow-hidden bg-gradient-to-b from-[#e0f2fe] via-[#f0f7fc] to-white">
        
        {/* Layer 1: Background Sky */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#e0f2fe] via-[#f0f7fc] to-white z-10" />

        {/* Layer 2: Parallax Text (Giant "2030" sliding behind the scenery) */}
        <div 
          ref={textRef}
          className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none"
          style={{
            transform: "translateY(0px) scale(1.8)",
            willChange: "transform, opacity",
          }}
        >
          <div className="text-center font-mono select-none">
            <h1 className="text-[12vw] font-black text-blue-900 tracking-widest leading-none drop-shadow-md">
              2030
            </h1>
            <p className="text-xs uppercase tracking-widest text-[#0071e3] font-bold mt-2">
              The carbon neutral milestone
            </p>
          </div>
        </div>

        {/* Layer 3: Foreground (Organic SVG Cutout Scenery - Foliage and Hills) */}
        <div className="absolute inset-0 z-30 pointer-events-none flex flex-col justify-between">
          {/* Top Hanging Branches (SVG) */}
          <svg className="w-full h-[22vh] text-[#10b981] fill-current overflow-visible" viewBox="0 0 1000 200" preserveAspectRatio="none">
            <path d="M0,0 Q150,120 300,40 T600,80 T900,20 T1000,0 L1000,0 L0,0 Z" opacity="0.95" />
            <path d="M0,0 Q200,80 400,20 T800,60 T1000,0 Z" opacity="0.6" className="text-[#38bdf8]/40" />
            {/* Hanging Leaves */}
            <path d="M150,60 Q180,90 200,60 Q170,30 150,60" className="text-[#10b981]" />
            <path d="M450,45 Q480,75 500,45 Q470,15 450,45" className="text-[#10b981]" />
            <path d="M720,50 Q750,80 770,50 Q740,20 720,50" className="text-[#059669]" />
          </svg>
          
          {/* Bottom Rolling Hills Silhouette (SVG) */}
          <svg className="w-full h-[28vh] text-[#0f766e] fill-current overflow-visible" viewBox="0 0 1000 300" preserveAspectRatio="none">
            <path d="M0,300 Q150,150 350,220 T750,140 T1000,300 Z" opacity="0.9" className="text-[#10b981]" />
            <path d="M0,300 Q250,180 500,240 T1000,200 L1000,300 Z" opacity="0.95" className="text-[#059669]" />
            <path d="M0,300 Q300,100 700,200 T1000,300 Z" opacity="0.98" className="text-[#0f766e]" />
            {/* Small environmental plants */}
            <path d="M100,220 C120,180 150,180 170,220 Z" className="text-[#34d399]" />
            <path d="M850,200 C870,160 900,160 920,200 Z" className="text-[#34d399]" />
          </svg>
        </div>

      </div>

      {/* Layer 4: The Main Dashboard Grid (Flows naturally below the Parallax Hero) */}
      <div className="relative z-40 bg-[#f5f5f7] pt-12 pb-24 px-6 border-t border-slate-200/60">
        <div className="max-w-6xl w-full mx-auto space-y-12">
          {children}
        </div>
      </div>
    </div>
  );
}
