"use client";

import { useEffect, useState, useCallback, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { 
  Sparkles, 
  RefreshCw, 
  Download, 
  ChevronsLeftRight, 
  Zap, 
  Sliders, 
  Palette,
  CheckCircle,
  MessageSquare
} from "lucide-react";
import { Swatch } from "../../types";

function A2UIContent() {
  const searchParams = useSearchParams();
  const initialSwatchId = searchParams.get("swatch_id") || "";
  const initialProductUrl = searchParams.get("product_url") || "";
  const initialGeneratedUrl = searchParams.get("generated_url") || "";
  const initialFeedback = searchParams.get("feedback") || "";

  const [productUrl, setProductUrl] = useState<string>(initialProductUrl);
  const [generatedUrl, setGeneratedUrl] = useState<string | null>(initialGeneratedUrl || null);
  const [selectedSwatch, setSelectedSwatch] = useState<Swatch | null>(null);
  const [swatches, setSwatches] = useState<Swatch[]>([]);
  const [feedback, setFeedback] = useState(initialFeedback);
  const [aspectRatio, setAspectRatio] = useState<string>("1:1");
  const [imageSize, setImageSize] = useState<string>("2K");
  
  // App/UI States
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  
  // Slider State
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const backendUrl = typeof window !== "undefined" && window.location.port !== "3000" ? "" : (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000");

  const DEFAULT_PLACEHOLDER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'><rect width='100%' height='100%' fill='%231e293b'/></svg>";

  const getAssetUrl = useCallback((path: string | undefined | null) => {
    if (!path) return DEFAULT_PLACEHOLDER;
    if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) {
      return path;
    }
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return backendUrl ? `${backendUrl}${cleanPath}` : cleanPath;
  }, [backendUrl]);

  // Fetch swatches catalog
  const fetchSwatches = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/refabrication/swatches`);
      if (!res.ok) throw new Error("Failed to load materials catalog");
      const data = await res.json();
      const sw: Swatch[] = data.swatches || [];
      setSwatches(sw);
      
      // Auto-select swatch matching the initial ID
      if (initialSwatchId) {
        const found = sw.find((s) => s.id === initialSwatchId);
        if (found) setSelectedSwatch(found);
        else if (sw.length > 0) setSelectedSwatch(sw[0]);
      } else if (sw.length > 0) {
        setSelectedSwatch(sw[0]);
      }
    } catch (e) {
      console.error(e);
      setError("Failed to retrieve material swatches.");
    }
  };

  useEffect(() => {
    fetchSwatches();
  }, [initialSwatchId]);

  // Handle Drag/Move for Comparison Slider
  const handleMouseMove = useCallback((e: MouseEvent | React.MouseEvent) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const clientX = 'touches' in e 
      ? ((e as any).touches.length > 0 ? (e as any).touches[0].clientX : 0) 
      : (e as React.MouseEvent).clientX;
      
    if (clientX === 0 && 'touches' in e) return;

    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  }, [isDragging]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleTouchStart = useCallback(() => {
    setIsDragging(true);
  }, []);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      const handleMove = (e: MouseEvent) => handleMouseMove(e);
      window.addEventListener("mousemove", handleMove);
      window.addEventListener("mouseup", handleMouseUp);
      return () => {
        window.removeEventListener("mousemove", handleMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);

  // Re-generate refabricated image from within A2UI using the current configurations
  const handleRegenerate = async () => {
    if (!productUrl || !selectedSwatch) {
      setError("Missing base product image or selected swatch.");
      return;
    }

    setIsLoading(true);
    setLoadingMessage(`Re-generating texture using ${selectedSwatch.name}...`);
    setError(null);

    try {
      // 1. Fetch original product image bytes from URL
      const imageFetchRes = await fetch(productUrl);
      if (!imageFetchRes.ok) {
        throw new Error("Unable to retrieve original product image. Please upload a new image.");
      }
      const imageBlob = await imageFetchRes.blob();
      const productFile = new File([imageBlob], "product_original.jpg", { type: imageBlob.type || "image/jpeg" });

      // 2. Prepare Form Data
      const formData = new FormData();
      formData.append("file", productFile);
      formData.append("swatch_id", selectedSwatch.id);
      formData.append("aspect_ratio", aspectRatio);
      formData.append("image_size", imageSize);
      if (feedback.trim()) {
        formData.append("feedback", feedback.trim());
      }

      // 3. Post to generation endpoint
      const genRes = await fetch(`${backendUrl}/api/refabrication/generate`, {
        method: "POST",
        body: formData,
      });

      if (!genRes.ok) {
        const errData = await genRes.json();
        throw new Error(errData.detail || "Refabrication generation failed.");
      }

      const genData = await genRes.json();
      setGeneratedUrl(genData.image);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Re-fabrication failed.");
    } finally {
      setIsLoading(false);
    }
  };

  // Categories
  const categories = ["All", "Fabrics", "Leathers", "Woods", "Metals", "Specialty"];
  const filteredSwatches = swatches.filter(
    (s) => activeCategory === "All" || s.category.toLowerCase() === activeCategory.toLowerCase()
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans flex flex-col p-4 md:p-6 overflow-x-hidden selection:bg-indigo-500/35 selection:text-white">
      {/* Top Title Bar */}
      <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-900">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/10">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <div>
            <h1 className="font-extrabold text-[13px] tracking-tight text-white flex items-center gap-2">
              Refabrication Studio
              <span className="px-1.5 py-0.5 rounded text-[8px] uppercase tracking-widest font-black bg-indigo-500/10 text-indigo-400 border border-indigo-500/10">
                A2UI Extension
              </span>
            </h1>
            <p className="text-[9px] font-medium text-slate-500 -mt-0.5">Gemini Custom Agent Workspace integration</p>
          </div>
        </div>
        
        {/* Settings Badges */}
        <div className="flex gap-2">
          <div className="px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-[8px] font-black uppercase text-slate-400 flex items-center gap-1.5">
            <Zap className="w-2.5 h-2.5 text-yellow-500" /> Flash Image
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-950/40 border border-red-900/30 rounded-xl text-[10px] font-semibold text-red-400">
          ⚠️ {error}
        </div>
      )}

      {/* Main Grid: Interactive Workbench (Left) & Controls (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 items-start">
        
        {/* Workspace Display Area */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center bg-slate-900/10 dark:bg-slate-900/5 border border-slate-900 p-4 rounded-3xl min-h-[380px] lg:min-h-[460px] relative overflow-hidden">
          {isLoading && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center space-y-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
                <Sparkles className="w-4 h-4 text-indigo-400 absolute inset-0 m-auto animate-pulse" />
              </div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-350">{loadingMessage}</p>
            </div>
          )}

          {generatedUrl && productUrl ? (
            <div 
              ref={containerRef}
              className="relative w-full max-w-[420px] aspect-square flex items-center justify-center select-none overflow-hidden rounded-2xl bg-slate-900/30 max-h-[420px]"
              style={{ aspectRatio: aspectRatio.replace(":", " / ") }}
            >
              {/* Under Image: Refabricated Output (Final) */}
              <img 
                src={getAssetUrl(generatedUrl)} 
                alt="Refabricated Output" 
                className="absolute inset-0 w-full h-full object-contain pointer-events-none" 
              />

              {/* Over Image: Original Base Image Container */}
              <div 
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ width: `${sliderPosition}%` }}
              >
                <img 
                  src={productUrl} 
                  alt="Original Reference" 
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  style={{ width: containerRef.current?.getBoundingClientRect().width || "420px", maxWidth: "420px" }}
                />
                <div className="absolute top-3 left-3 bg-slate-900/90 backdrop-blur-sm px-2 py-0.5 rounded text-white text-[8px] font-black tracking-wider uppercase z-20">
                  Original Reference
                </div>
              </div>

              <div className="absolute top-3 right-3 bg-indigo-600/90 backdrop-blur-sm px-2 py-0.5 rounded text-white text-[8px] font-black tracking-wider uppercase z-20 pointer-events-none">
                Refabricated View
              </div>

              {/* Interactive Slider Divider Handle */}
              <div 
                className="absolute inset-y-0 w-6 -ml-3 z-30 cursor-ew-resize flex items-center justify-center"
                style={{ left: `${sliderPosition}%` }}
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
              >
                <div className="w-0.5 h-full bg-white/80 shadow-[0_0_8px_rgba(255,255,255,0.7)] pointer-events-none"></div>
                <div className="absolute w-7 h-7 rounded-full bg-white text-slate-950 shadow-xl flex items-center justify-center cursor-ew-resize select-none pointer-events-none border border-slate-200">
                  <ChevronsLeftRight className="w-3 h-3" />
                </div>
              </div>

              {/* Download Action Float Button */}
              <a
                href={getAssetUrl(generatedUrl)}
                download={`refabrication-${selectedSwatch?.id || "custom"}.png`}
                className="absolute bottom-3 right-3 bg-slate-900/90 hover:bg-slate-800 text-white p-2 rounded-full shadow-lg transition-transform transform hover:scale-110 z-40 border border-white/10"
                title="Download Refabricated Image"
              >
                <Download className="w-3.5 h-3.5" />
              </a>
            </div>
          ) : productUrl ? (
            <div className="flex flex-col items-center justify-center p-6 text-center">
              <img 
                src={productUrl} 
                alt="Product Base" 
                className="w-full max-w-[280px] rounded-xl object-contain shadow-2xl mb-4 border border-slate-800"
              />
              <p className="text-[10px] text-slate-400 font-semibold mb-3">Product Base Loaded from Gemini Chat</p>
              <button 
                onClick={handleRegenerate}
                className="bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-[10px] font-black uppercase tracking-wider px-4 py-2.5 rounded-xl shadow-lg shadow-indigo-600/10 flex items-center gap-2 transition-all duration-200"
              >
                <Sparkles className="w-3.5 h-3.5" /> Run Re-fabrication
              </button>
            </div>
          ) : (
            <div className="text-center p-6 space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-900/50 border border-slate-800 flex items-center justify-center mx-auto mb-3">
                <Sliders className="w-5 h-5 text-slate-500" />
              </div>
              <h3 className="font-extrabold text-xs text-white uppercase tracking-wider">No base product loaded</h3>
              <p className="text-[9px] text-slate-500 max-w-[260px] mx-auto">
                Interact with the Refabrication Studio Custom Agent in Gemini chat to send a product image here.
              </p>
            </div>
          )}
        </div>

        {/* Configurations & Feedback Panel (Right) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Swatches Catalog Selection */}
          <div className="bg-slate-900/30 border border-slate-900 p-4 rounded-3xl space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-[10px] text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-indigo-400" /> Material Swatches
              </h3>
            </div>

            {/* Filter Tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-1.5 scrollbar-thin">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[9px] font-extrabold uppercase tracking-wider transition whitespace-nowrap border ${
                    activeCategory === cat
                      ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/10"
                      : "bg-slate-900/40 border-slate-800/80 text-slate-400 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Swatches Horizontal Grid */}
            <div className="grid grid-cols-5 gap-2 max-h-[145px] overflow-y-auto pr-1 scrollbar-thin">
              {filteredSwatches.map((s) => {
                const imgUrl = (s.associated_file && !s.associated_file.startsWith("sample_img"))
                  ? getAssetUrl(s.associated_file)
                  : null;
                const isSelected = selectedSwatch?.id === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSelectedSwatch(s);
                    }}
                    className={`w-full aspect-square rounded-xl relative overflow-hidden border-2 transition duration-200 hover:scale-105 ${
                      isSelected
                        ? "ring-4 ring-indigo-500/20 border-indigo-500 shadow-md"
                        : "border-slate-800 hover:border-slate-600"
                    }`}
                    title={s.name}
                  >
                    {imgUrl ? (
                      <img src={imgUrl} alt={s.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full" style={{ backgroundColor: s.color_hex }} />
                    )}
                    {isSelected && (
                      <div className="absolute inset-0 bg-indigo-900/10 flex items-center justify-center">
                        <span className="w-2 h-2 rounded-full bg-white shadow-md border border-indigo-500"></span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Swatch details */}
            {selectedSwatch && (
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-900 space-y-1">
                <h4 className="font-extrabold text-[10px] text-white flex items-center gap-1.5">
                  {selectedSwatch.name}
                  <span className="px-1 py-0.2 rounded text-[7px] uppercase tracking-wider font-black bg-indigo-500/20 text-indigo-400">
                    {selectedSwatch.percentage}
                  </span>
                </h4>
                <p className="text-[8px] font-mono text-slate-500 uppercase tracking-widest">
                  Composition: {selectedSwatch.fiber_content}
                </p>
                <div className="text-[8px] text-slate-450 leading-relaxed max-h-[60px] overflow-y-auto pr-1 scrollbar-thin pt-1 border-t border-slate-900">
                  {selectedSwatch.desc}
                </div>
              </div>
            )}
          </div>

          {/* Adjustments Feedback */}
          <div className="bg-slate-900/30 border border-slate-900 p-4 rounded-3xl space-y-3">
            <h3 className="font-black text-[10px] text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-indigo-400" /> Fine-tuning Adjustments
            </h3>
            
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="e.g. 'Preserve the gold hardware and apply the suede material exclusively to the main leather panels...'"
              rows={3}
              className="w-full p-3 rounded-2xl bg-slate-950 border border-slate-900 text-[10px] font-medium text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all scrollbar-thin leading-relaxed"
            />

            {/* Generation Parameters */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[8px] font-black uppercase text-slate-500 tracking-wider mb-1">Aspect Ratio</label>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-900 text-[9px] font-bold text-slate-300 focus:outline-none focus:border-indigo-500"
                >
                  <option value="1:1">1:1 Square</option>
                  <option value="4:3">4:3 Standard</option>
                  <option value="16:9">16:9 Landscape</option>
                  <option value="3:4">3:4 Portrait</option>
                </select>
              </div>
              
              <div>
                <label className="block text-[8px] font-black uppercase text-slate-500 tracking-wider mb-1">Resolution</label>
                <select
                  value={imageSize}
                  onChange={(e) => setImageSize(e.target.value)}
                  className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-900 text-[9px] font-bold text-slate-300 focus:outline-none focus:border-indigo-500"
                >
                  <option value="2K">2K Resolution</option>
                  <option value="3K">3K Resolution</option>
                  <option value="4K">4K Ultra HD</option>
                </select>
              </div>
            </div>

            {/* Re-generate Button */}
            <button
              onClick={handleRegenerate}
              disabled={isLoading || !productUrl}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-40 disabled:pointer-events-none active:scale-98 text-white text-[10px] font-black uppercase tracking-widest py-3 rounded-2xl shadow-lg shadow-indigo-600/10 flex items-center justify-center gap-2 transition-all duration-200 mt-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Update Re-fabrication
            </button>
          </div>

        </div>
        
      </div>
    </div>
  );
}

export default function A2UIPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center font-sans">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-500/20 border-t-indigo-500 animate-spin mb-2"></div>
        <p className="text-[9px] font-black uppercase tracking-wider text-slate-500">Loading workspace...</p>
      </div>
    }>
      <A2UIContent />
    </Suspense>
  );
}
