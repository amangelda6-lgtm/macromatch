import React, { useState, useRef } from "react";
import { dbService } from "../firebase";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Camera, RefreshCw, Upload, Check, AlertCircle, Plus } from "lucide-react";
import { LiquidButton } from "./ui/liquid-glass-button";

const DEMO_TRAYS = [
  {
    name: "Grilled Chicken Breast",
    image: "https://images.unsplash.com/photo-1604503468506-a8da13d82791?auto=format&fit=crop&w=400&q=80",
    description: "Lean protein, cooked",
    mockMacros: { p: 31, c: 0, f: 3.5 }
  },
  {
    name: "White Rice Bowl",
    image: "https://images.unsplash.com/photo-1536304997881-a372c179924b?auto=format&fit=crop&w=400&q=80",
    description: "Carbohydrate source",
    mockMacros: { p: 4, c: 45, f: 1 }
  },
  {
    name: "Fresh Red Apple",
    image: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=400&q=80",
    description: "Fiber & simple carbs",
    mockMacros: { p: 0.5, c: 25, f: 0.3 }
  },
  {
    name: "Chocolate Chip Cookie",
    image: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=400&q=80",
    description: "Sugar & fat source",
    mockMacros: { p: 2, c: 30, f: 8 }
  }
];

// Telemetry Stepper Inputs
function StepperInput({ value, onChange, label, textColor }) {
  return (
    <div className="flex flex-col items-center font-sans">
      <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
        {label}
      </span>
      <div className="flex items-center gap-1 bg-slate-50 p-1 border border-slate-200 rounded-full">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          className="w-7 h-7 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-brand-primary flex items-center justify-center font-black text-xs select-none active:scale-95 transition-all shadow-sm"
        >
          -
        </button>
        <input
          type="number"
          required
          min="0"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className={`w-9 border-0 bg-transparent py-1 text-center text-xs ${textColor} font-bold focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
        />
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          className="w-7 h-7 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-brand-primary flex items-center justify-center font-black text-xs select-none active:scale-95 transition-all shadow-sm"
        >
          +
        </button>
      </div>
    </div>
  );
}

export default function TrayScanner({ currentUser }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  
  const [foodItem, setFoodItem] = useState("");
  const [protein, setProtein] = useState(0);
  const [carbs, setCarbs] = useState(0);
  const [fat, setFat] = useState(0);
  const [isScanned, setIsScanned] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const fileInputRef = useRef(null);

  const fileToGenerativePart = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve({
          inlineData: {
            data: reader.result.split(',')[1],
            mimeType: file.type
          }
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const analyzeFood = async (imageFile, demoIndex = null) => {
    setLoading(true);
    setError("");
    setIsSuccess(false);
    
    await new Promise(r => setTimeout(r, 1200));

    if (dbService.geminiApiKey) {
      try {
        const genAI = new GoogleGenerativeAI(dbService.geminiApiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        
        let textResult;
        
        const systemPrompt = `You are a nutritional analysis agent. Estimate the macronutrients (Protein, Carbs, Fats in grams) for a standard single serving of this food item. Respond with ONLY a valid, clean JSON object matching the schema below, without any markdown formatting, backticks, or trailing characters:
{
  "foodItem": "Name of the food",
  "estimatedProtein": 25,
  "estimatedCarbs": 10,
  "estimatedFat": 5
}`;

        if (demoIndex !== null) {
          const result = await model.generateContent([
            systemPrompt,
            `Analyze the food named "${DEMO_TRAYS[demoIndex].name}".`
          ]);
          textResult = result.response.text();
        } else if (imageFile) {
          const part = await fileToGenerativePart(imageFile);
          const result = await model.generateContent([
            systemPrompt,
            part
          ]);
          textResult = result.response.text();
        }

        const cleanedText = textResult
          .replace(/```json/gi, "")
          .replace(/```/gi, "")
          .trim();

        const data = JSON.parse(cleanedText);
        
        setFoodItem(data.foodItem || "Unknown Food");
        setProtein(Math.round(data.estimatedProtein || 0));
        setCarbs(Math.round(data.estimatedCarbs || 0));
        setFat(Math.round(data.estimatedFat || 0));
        setIsScanned(true);
      } catch (err) {
        console.error("Gemini Vision failed, falling back to estimates:", err);
        applyFallback(imageFile, demoIndex);
      }
    } else {
      applyFallback(imageFile, demoIndex);
    }
    setLoading(false);
  };

  const applyFallback = (imageFile, demoIndex) => {
    if (demoIndex !== null) {
      const demo = DEMO_TRAYS[demoIndex];
      setFoodItem(demo.name);
      setProtein(demo.mockMacros.p);
      setCarbs(demo.mockMacros.c);
      setFat(demo.mockMacros.f);
      setIsScanned(true);
    } else if (imageFile) {
      const name = imageFile.name.toLowerCase();
      let guessedItem = "Cafeteria Dish";
      let p = 12, c = 25, f = 6;

      if (name.includes("chicken") || name.includes("breast") || name.includes("meat")) {
        guessedItem = "Chicken Breast (Estimated)";
        p = 28; c = 0; f = 3;
      } else if (name.includes("rice") || name.includes("carb") || name.includes("pasta")) {
        guessedItem = "Starchy Carb (Estimated)";
        p = 3; c = 40; f = 1;
      } else if (name.includes("apple") || name.includes("fruit") || name.includes("banana")) {
        guessedItem = "Fruit Component (Estimated)";
        p = 0; c = 22; f = 0;
      } else if (name.includes("cookie") || name.includes("sweet") || name.includes("chocolate")) {
        guessedItem = "Sweet Treat (Estimated)";
        p = 2; c = 32; f = 9;
      }

      setFoodItem(guessedItem);
      setProtein(p);
      setCarbs(c);
      setFat(f);
      setIsScanned(true);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedImageFile(file);
      setSelectedImage(URL.createObjectURL(file));
      analyzeFood(file, null);
    }
  };

  const selectDemo = (idx) => {
    setSelectedImageFile(null);
    setSelectedImage(DEMO_TRAYS[idx].image);
    analyzeFood(null, idx);
  };

  const handlePostListing = async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    
    setLoading(true);
    try {
      await dbService.addListing({
        giverId: currentUser.id,
        giverName: currentUser.name,
        giverLocation: currentUser.location,
        itemDescription: foodItem,
        macros: { p: protein, c: carbs, f: fat }
      });
      setIsSuccess(true);
      setTimeout(() => {
        setSelectedImage(null);
        setSelectedImageFile(null);
        setIsScanned(false);
        setIsSuccess(false);
        setFoodItem("");
        setProtein(0);
        setCarbs(0);
        setFat(0);
      }, 1200);
    } catch (err) {
      setError("Post failed: " + err.message);
    }
    setLoading(false);
  };

  return (
    <div className="apple-glass-card p-6 shadow-xl transition-all duration-300 hover:scale-[1.01] will-change-transform">
      <div className="mb-6 font-sans">
        <span className="text-xs font-semibold tracking-tight text-brand-primary flex items-center gap-1.5">
          <Camera className="h-3.5 w-3.5 text-brand-primary" />
          04 / Component Scanner
        </span>
        <h3 className="text-2xl font-bold tracking-tight text-neutral-900 mt-2">
          The Tray Scanner
        </h3>
      </div>

      {/* Main Upload Box */}
      {!selectedImage && (
        <div className="space-y-6">
          <div 
            onClick={() => fileInputRef.current.click()}
            className="flex flex-col items-center justify-center border border-dashed border-slate-200 bg-slate-50/50 p-8 hover:bg-slate-100/50 hover:border-blue-400 transition-all cursor-pointer group rounded-2xl"
          >
            <div className="rounded-2xl bg-white p-4 mb-4 text-brand-primary transition-transform group-hover:scale-105 border border-slate-200/60 shadow-sm">
              <Upload className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-800 font-sans">Scan Surplus Component</p>
            <p className="text-xs text-slate-400 mt-1 font-sans">Upload lunch tray photo for auto-estimations</p>
            <input 
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/*"
              className="hidden"
            />
          </div>

          {/* Quick Demo Pickers */}
          <div className="border-t border-slate-200/60 pt-5">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block mb-3 font-sans">
              Or Choose a Demo Tray
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DEMO_TRAYS.map((demo, idx) => (
                <button
                  key={idx}
                  onClick={() => selectDemo(idx)}
                  className="flex items-center gap-3 rounded-2xl bg-white/80 border border-slate-200 p-2 text-left hover:bg-slate-50 transition-all hover:border-slate-300 shadow-sm"
                >
                  <img 
                    src={demo.image} 
                    alt={demo.name}
                    className="h-11 w-11 rounded-xl object-cover border border-slate-100"
                  />
                  <div className="overflow-hidden font-sans">
                    <p className="text-xs font-bold text-slate-800 truncate">{demo.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{demo.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Analyzing/Scanned State */}
      {selectedImage && (
        <div className="relative">
          <div className="relative h-44 w-full rounded-2xl overflow-hidden border border-slate-200/60 mb-5 bg-slate-100 shadow-inner">
            <img src={selectedImage} alt="Tray preview" className="w-full h-full object-cover opacity-95" />
            
            {loading && (
              <div className="absolute inset-0 bg-white/90 flex flex-col items-center justify-center text-brand-primary">
                <RefreshCw className="h-7 w-7 text-brand-primary animate-spin mb-2" />
                <p className="font-sans text-[9px] font-bold tracking-widest uppercase text-slate-400">Gemini Parsing Nutrition...</p>
              </div>
            )}
            
            {!loading && (
              <button 
                onClick={() => setSelectedImage(null)}
                className="absolute top-3 right-3 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 transition-all cursor-pointer shadow-sm"
              >
                Clear Plate
              </button>
            )}
          </div>

          {/* Form when scanned */}
          {isScanned && !loading && (
            <form onSubmit={handlePostListing} className="space-y-5">
              <div className="rounded-2xl bg-slate-50/70 p-4 border border-slate-200 space-y-4 shadow-sm">
                <div>
                  <label className="block font-sans text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                    Food Name
                  </label>
                  <input
                    type="text"
                    required
                    value={foodItem}
                    onChange={(e) => setFoodItem(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 font-sans font-semibold focus:border-brand-primary focus:outline-none"
                  />
                </div>

                {/* Steppers */}
                <div className="grid grid-cols-3 gap-2 border-t border-slate-200 pt-4">
                  <StepperInput
                    label="Protein (g)"
                    value={protein}
                    onChange={setProtein}
                    textColor="text-brand-danger"
                  />
                  <StepperInput
                    label="Carbs (g)"
                    value={carbs}
                    onChange={setCarbs}
                    textColor="text-brand-warning"
                  />
                  <StepperInput
                    label="Fat (g)"
                    value={fat}
                    onChange={setFat}
                    textColor="text-brand-success"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-600 flex items-center gap-2 font-sans">
                  <AlertCircle className="h-4.5 w-4.5 shrink-0" />
                  {error}
                </div>
              )}

              {isSuccess && (
                <div className="rounded-xl bg-white text-brand-success border border-brand-success/50 p-3.5 text-xs flex items-center justify-center gap-2 font-sans font-bold shadow-sm">
                  <Check className="h-4 w-4" />
                  Listed in cafeteria marketplace
                </div>
              )}

              {!isSuccess && (
                <LiquidButton
                  type="submit"
                  variant="default"
                  className="w-full text-white font-bold py-3.5 px-4 shadow-md flex items-center justify-center gap-2 cursor-pointer bg-brand-primary hover:bg-brand-primary/95 rounded-2xl transition"
                >
                  <Plus className="h-4 w-4" />
                  List in Marketplace
                </LiquidButton>
              )}
            </form>
          )}
        </div>
      )}
    </div>
  );
}
