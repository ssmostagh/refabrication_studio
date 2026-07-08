"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { 
  Sparkles, 
  RefreshCw, 
  Download, 
  Layers, 
  Upload, 
  CheckCircle, 
  Palette, 
  Sliders,
  Server,
  Zap,
  Image as ImageIcon,
  ChevronsLeftRight,
  Plus,
  X,
  ChevronDown,
  Trash2,
  Check,
  Eye,
  ShieldAlert,
  Shield,
  ShieldCheck,
  Lock,
  Key,
  LogOut
} from "lucide-react";


import FileDropzone from "@/components/FileDropzone";
import { UploadedImage, Swatch } from "../types";

export default function RefabricationStudio() {
  const [baseImage, setBaseImage] = useState<UploadedImage | null>(null);
  const [swatches, setSwatches] = useState<Swatch[]>([]);
  const [selectedSwatch, setSelectedSwatch] = useState<Swatch | null>(null);
  const [sampleProducts, setSampleProducts] = useState<any[]>([]);
  
  // Custom Swatch Upload State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isUploadingSwatch, setIsUploadingSwatch] = useState(false);
  const [swatchUploadError, setSwatchUploadError] = useState<string | null>(null);
  const [customSwatchName, setCustomSwatchName] = useState("");
  const [customSwatchFiber, setCustomSwatchFiber] = useState("");
  const [customSwatchGsm, setCustomSwatchGsm] = useState("");
  
  // Filter Categories
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [activeProductSource, setActiveProductSource] = useState<"upload" | "gallery">("upload");
  
  // Generation Parameters
  const [feedback, setFeedback] = useState("");
  const [showPromptTweaker, setShowPromptTweaker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [finalImage, setFinalImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Split Image Slider State
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [showMaterialPrompt, setShowMaterialPrompt] = useState(false);
  const [isSuccessNotificationVisible, setIsSuccessNotificationVisible] = useState(false);
  
  // Generation Settings (Aspect Ratio & Resolution)
  const [aspectRatio, setAspectRatio] = useState<string>("1:1");
  const [imageSize, setImageSize] = useState<string>("2K");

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

  const finalImageUrl = getAssetUrl(finalImage);

  const FALLBACK_SWATCHES: Swatch[] = [
    {
      id: "pecan_smooth_leather",
      name: "Pecan Smooth Leather",
      category: "Leathers",
      fiber_content: "Premium Top-Grain Leather",
      percentage: "100%",
      color_hex: "#8B5A2B",
      desc: "Visual Properties:\nGrain and Surface: A sophisticated, clean-finish leather with a uniform, smooth surface."
    },
    {
      id: "black_smooth_leather",
      name: "Black Smooth Leather",
      category: "Leathers",
      fiber_content: "Premium Leather",
      percentage: "100%",
      color_hex: "#1A1A1A",
      desc: "Visual Properties:\nGrain and Surface: Sophisticated clean-finish leather featuring a uniform smooth surface."
    },
    {
      id: "chalk_pebble_leather",
      name: "Chalk Pebble Leather",
      category: "Leathers",
      fiber_content: "Full-Grain Pebbled Leather",
      percentage: "100%",
      color_hex: "#F5F5F5",
      desc: "Visual Properties:\nGrain and Surface: Prominent tumbled pebble-grain texture."
    },
    {
      id: "pebble_olive_leather",
      name: "Olive Pebble Leather",
      category: "Leathers",
      fiber_content: "Pebbled Leather",
      percentage: "100%",
      color_hex: "#556B2F",
      desc: "Visual Properties:\nGrain and Surface: Full-grain pebbled texture in muted olive earth tone."
    },
    {
      id: "clay_suede",
      name: "Clay Suede",
      category: "Leathers",
      fiber_content: "Calfskin Suede",
      percentage: "100%",
      color_hex: "#D2B48C",
      desc: "Visual Properties:\nGrain and Surface: Signature finely brushed nap with rich velvety clay texture."
    },
    {
      id: "maroon_suede",
      name: "Maroon Suede",
      category: "Leathers",
      fiber_content: "Calfskin Suede",
      percentage: "100%",
      color_hex: "#800000",
      associated_file: "uploads/swatches/maroon_suede.png",
      desc: "Visual Properties:\nGrain and Surface: Deep burgundy maroon hue with velvety hand-feel."
    },
    {
      id: "denim_suede",
      name: "Denim Suede",
      category: "Leathers",
      fiber_content: "Premium Suede Leather",
      percentage: "100%",
      color_hex: "#4682B4",
      desc: "Visual Properties:\nGrain and Surface: Unique indigo denim hue brushed suede nap."
    },
    {
      id: "walnut_hardwood",
      name: "Premium Walnut Hardwood",
      category: "Woods",
      fiber_content: "American Black Walnut Wood",
      percentage: "100%",
      color_hex: "#4A2E18",
      desc: "Visual Properties:\nGrain and Surface: Natural organic wood grain featuring sweeping cathedral patterns."
    },
    {
      id: "brushed_brass_metal",
      name: "Brushed Architectural Brass",
      category: "Metals",
      fiber_content: "Solid Brass Alloy",
      percentage: "100%",
      color_hex: "#B5A642",
      desc: "Visual Properties:\nGrain and Surface: Fine parallel directional brush linishing across warm brass."
    },
    {
      id: "woven_cotton_twill",
      name: "Heavyweight Tan Cotton Twill",
      category: "Fabrics",
      fiber_content: "Cotton",
      percentage: "100%",
      color_hex: "#C8B195",
      desc: "Visual Properties:\nGrain and Surface: Distinct diagonal 3/1 twill weave structure."
    },
    {
      id: "sapphire_velvet",
      name: "Luxe Sapphire Upholstery Velvet",
      category: "Fabrics",
      fiber_content: "High-Performance Viscose Velvet",
      percentage: "100%",
      color_hex: "#0F2557",
      desc: "Visual Properties:\nGrain and Surface: Densely woven plush sapphire blue pile."
    },
    {
      id: "indigo_suede",
      name: "Midnight Indigo Brushed Suede",
      category: "Leathers",
      fiber_content: "Premium Split-Grain Cowhide Suede",
      percentage: "100%",
      color_hex: "#2e3445",
      associated_file: "uploads/swatches/indigo_suede.png",
      desc: "Visual Properties:\nDrape and Flow: Structured semi-rigid drape characteristic of high-quality suede."
    },
    {
      id: "linen_3d",
      name: "Embroidered Trellis Natural Linen",
      category: "Fabrics",
      fiber_content: "100% Linen with Synthetic Embroidery",
      percentage: "100%",
      color_hex: "#D9D3C8",
      associated_file: "uploads/swatches/linen_3d.png",
      desc: "Visual Properties:\nDrape and Flow: Structured medium-weight linen with raised geometric trellis embroidery."
    },
    {
      id: "plaid_orangeturquoise",
      name: "Autumnal Brushed Flannel Plaid",
      category: "Fabrics",
      fiber_content: "100% Brushed Cotton Flannel",
      percentage: "100%",
      color_hex: "#D97706",
      associated_file: "uploads/swatches/plaid_orangeturquoise.png",
      desc: "Visual Properties:\nDrape and Flow: Cozy brushed flannel plaid texture."
    },
    {
      id: "porcelain_linen",
      name: "Blue and White Ikat Floral Linen",
      category: "Fabrics",
      fiber_content: "100% Linen",
      percentage: "100%",
      color_hex: "#5D82B5",
      associated_file: "uploads/swatches/porcelain_linen.png",
      desc: "Visual Properties:\nDrape and Flow: Blue and white ikat floral print on natural linen."
    },
    {
      id: "stainedglass_silk",
      name: "Stained Glass Floral Silk Charmeuse",
      category: "Fabrics",
      fiber_content: "100% Mulberry Silk",
      percentage: "100%",
      color_hex: "#86C556",
      associated_file: "uploads/swatches/stainedglass_silk.png",
      desc: "Visual Properties:\nDrape and Flow: Fluid silk charmeuse with stained glass floral motif."
    }
  ];

  const FALLBACK_SAMPLES = [
    { id: "beanbag", name: "Beanbag", url: "/uploads/sample_products/beanbag.png", mime: "image/png" },
    { id: "cowboyboots", name: "Cowboy Boots", url: "/uploads/sample_products/cowboyboots.jpg", mime: "image/jpeg" },
    { id: "fakegooglebag", name: "Fake Google Bag", url: "/uploads/sample_products/fakegooglebag.png", mime: "image/png" },
    { id: "kisslockbamboohandle", name: "Kisslock Bamboo Handle", url: "/uploads/sample_products/kisslockbamboohandle.jpg", mime: "image/jpeg" },
    { id: "laurent-sofa-76-96-1-xl", name: "Laurent Sofa", url: "/uploads/sample_products/laurent-sofa-76-96-1-xl.jpg", mime: "image/jpeg" },
    { id: "nicasio-rectangular-coffee-table-60-l", name: "Nicasio Coffee Table", url: "/uploads/sample_products/nicasio-rectangular-coffee-table-60-l.jpg", mime: "image/jpeg" },
    { id: "petite-groovy-swivel-chair-xl", name: "Petite Groovy Swivel Chair", url: "/uploads/sample_products/petite-groovy-swivel-chair-xl.jpg", mime: "image/jpeg" }
  ];

  // Fetch Swatches
  const fetchSwatches = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/refabrication/swatches`);
      if (!res.ok) throw new Error("Failed to load materials catalog");
      
      const data = await res.json();
      const loaded = data.swatches && data.swatches.length > 0 ? data.swatches : FALLBACK_SWATCHES;
      setSwatches(loaded);
      if (loaded.length > 0 && !selectedSwatch) {
        setSelectedSwatch(loaded[0]);
      }
    } catch (e) {
      console.error("Swatches fetch failed, using fallback swatches:", e);
      setSwatches(FALLBACK_SWATCHES);
      if (!selectedSwatch && FALLBACK_SWATCHES.length > 0) {
        setSelectedSwatch(FALLBACK_SWATCHES[0]);
      }
    }
  };

  // Admin Authorization Key (URL parameter or localStorage)
  const [adminKey, setAdminKey] = useState<string | null>(null);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const [adminKeyInput, setAdminKeyInput] = useState<string>("");
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);
  const [isAdminAuthenticating, setIsAdminAuthenticating] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlKey = params.get("admin_key") || params.get("admin");
      const storedKey = localStorage.getItem("refabrication_admin_key");
      const key = urlKey || storedKey;
      if (key) {
        setAdminKey(key);
        fetchPendingSwatches(key);
      }
    }
  }, []);

  // Pending Swatches State (Admin Only)
  const [pendingSwatches, setPendingSwatches] = useState<Swatch[]>([]);
  const [showPendingOnly, setShowPendingOnly] = useState<boolean>(false);

  const fetchPendingSwatches = async (overrideKey?: string) => {
    const activeKey = overrideKey || adminKey;
    if (!activeKey) return;
    try {
      const res = await fetch(`${backendUrl}/api/refabrication/swatches/pending?admin_key=${encodeURIComponent(activeKey)}`, {
        headers: {
          "x-admin-key": activeKey,
        }
      });
      if (res.ok) {
        const data = await res.json();
        setPendingSwatches(data.pending || []);
      }
    } catch (err) {
      console.error("Failed to fetch pending swatches", err);
    }
  };

  const handleAdminLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const keyToTest = adminKeyInput.trim();
    if (!keyToTest) {
      setAdminAuthError("Please enter your Admin Security Key.");
      return;
    }
    setIsAdminAuthenticating(true);
    setAdminAuthError(null);

    try {
      const res = await fetch(`${backendUrl}/api/refabrication/swatches/pending?admin_key=${encodeURIComponent(keyToTest)}`, {
        headers: {
          "x-admin-key": keyToTest,
          "Cache-Control": "no-cache"
        }
      });
      if (!res.ok) {
        throw new Error("Invalid Admin Key. Authorization denied.");
      }
      const data = await res.json();
      setAdminKey(keyToTest);
      if (typeof window !== "undefined") {
        localStorage.setItem("refabrication_admin_key", keyToTest);
      }
      setPendingSwatches(data.pending || []);
      setShowPendingOnly(true);
      setIsAdminModalOpen(false);
      setAdminKeyInput("");
    } catch (err) {
      setAdminAuthError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setIsAdminAuthenticating(false);
    }
  };

  const handleAdminLogout = () => {
    setAdminKey(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem("refabrication_admin_key");
    }
    setShowPendingOnly(false);
  };

  const handleApproveSwatch = async (swatchId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!adminKey) return;
    try {
      const res = await fetch(`${backendUrl}/api/refabrication/swatches/${swatchId}/approve?admin_key=${encodeURIComponent(adminKey)}`, {
        method: "POST"
      });
      if (res.ok) {
        await fetchSwatches();
        await fetchPendingSwatches();
      }
    } catch (err) {
      console.error("Failed to approve swatch:", err);
    }
  };

  // Delete custom swatch (Admin Only)
  const handleDeleteSwatch = async (swatchId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!adminKey) return;
    try {
      const res = await fetch(`${backendUrl}/api/refabrication/swatches/${swatchId}?admin_key=${encodeURIComponent(adminKey)}`, {
        method: "DELETE"
      });
      if (res.ok) {
        if (selectedSwatch?.id === swatchId) {
          setSelectedSwatch(null);
        }
        await fetchSwatches();
        await fetchPendingSwatches();
      }
    } catch (err) {
      console.error("Failed to delete swatch:", err);
    }
  };




  // Fetch Sample Products uploaded to backend
  const fetchSampleProducts = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/refabrication/sample_products`);
      if (!res.ok) throw new Error("Failed to load sample products");
      
      const data = await res.json();
      const loaded = data.samples && data.samples.length > 0 ? data.samples : FALLBACK_SAMPLES;
      setSampleProducts(loaded);
    } catch (e) {
      console.error("Sample products fetch failed, using fallback samples:", e);
      setSampleProducts(FALLBACK_SAMPLES);
    }
  };

  useEffect(() => {
    fetchSwatches();
    fetchPendingSwatches();
    fetchSampleProducts();
  }, []);

  // Handle upload of custom physical swatch image
  const handleCustomSwatchUpload = async (files: UploadedImage[]) => {
    if (files.length === 0) return;
    const swatchFile = files[0];
    
    setIsUploadingSwatch(true);
    setSwatchUploadError(null);
    
    try {
      const formData = new FormData();
      formData.append("file", swatchFile.file!);
      if (customSwatchName.trim()) {
        formData.append("name", customSwatchName.trim());
      }
      if (customSwatchFiber.trim()) {
        formData.append("fiber_content", customSwatchFiber.trim());
      }
      if (customSwatchGsm.trim()) {
        formData.append("gsm", customSwatchGsm.trim());
      }
      
      const response = await fetch(`${backendUrl}/api/refabrication/upload_swatch`, {
        method: "POST",
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error("Failed to parameterize custom swatch. Please verify image file format.");
      }
      
      const result = await response.json();
      const newSwatch: Swatch = result.swatch;
      
      // Update pending catalog and select the newly parameterized swatch
      setSelectedSwatch(newSwatch);
      await fetchPendingSwatches();
      setShowPendingOnly(true); // Switch to review queue view automatically!
      setCustomSwatchName("");
      setCustomSwatchFiber("");
      setCustomSwatchGsm("");
      setIsUploadModalOpen(false); // Close modal on success!

      
      // Show dynamic notification feedback
      setIsSuccessNotificationVisible(true);
      setTimeout(() => setIsSuccessNotificationVisible(false), 5000);
      
    } catch (e) {
      console.error(e);
      setSwatchUploadError(e instanceof Error ? e.message : "Failed to upload custom swatch.");
    } finally {
      setIsUploadingSwatch(false);
    }
  };

  // Convert Sample Product to UploadedImage file on load
  const handleSelectSample = async (sample: any) => {
    setIsLoading(true);
    setLoadingMessage(`Loading sample product: ${sample.name}...`);
    setError(null);
    setFinalImage(null);
    
    const sampleUrl = getAssetUrl(sample.url);
    const fetchUrl = `${sampleUrl}?t=${Date.now()}`;
    
    try {
      const response = await fetch(fetchUrl);
      if (!response.ok) throw new Error("Failed to fetch sample image from local server.");
      
      const blob = await response.blob();
      const file = new File([blob], `${sample.id}.jpg`, { type: sample.mime });
      
      // Convert to base64
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.includes(",") ? result.split(",")[1] : result;
        
        // Load image to get dimensions
        const img = new Image();
        img.onload = () => {
          setBaseImage({
            id: sample.id,
            file,
            preview: sampleUrl,
            base64,
            mimeType: sample.mime,
            width: img.width,
            height: img.height,
          });
          setIsLoading(false);
        };
        img.src = sampleUrl;
      };
    } catch (err) {
      console.error("Blob fetch failed for sample product, executing resilient image canvas fallback:", err);
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const dataUrl = canvas.toDataURL(sample.mime || "image/png");
          const b64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
          setBaseImage({
            id: sample.id,
            file: new File([], `${sample.id}.jpg`, { type: sample.mime }),
            preview: sampleUrl,
            base64: b64,
            mimeType: sample.mime,
            width: img.width,
            height: img.height,
          });
        }
        setIsLoading(false);
      };
      img.onerror = () => {
        // Ultimate fallback: set preview URL directly so user can still see and select it
        setBaseImage({
          id: sample.id,
          file: new File([], `${sample.id}.jpg`, { type: sample.mime }),
          preview: sampleUrl,
          base64: "",
          mimeType: sample.mime,
          width: 500,
          height: 500,
        });
        setIsLoading(false);
      };
      img.src = sampleUrl;
    }
  };

  const handleProductUpload = (images: any[]) => {
    if (images.length > 0) {
      setBaseImage(images[0]);
      setFinalImage(null);
      setError(null);
    }
  };

  const handleGenerate = useCallback(async () => {
    if (!baseImage || !selectedSwatch) {
      setError("Please upload a base product image and select a material swatch.");
      return;
    }

    setIsLoading(true);
    setLoadingMessage(`Re-fabricating product in ${selectedSwatch.name}...`);
    setError(null);
    setFinalImage(null);

    try {
      const formData = new FormData();
      formData.append("file", baseImage.file!);
      formData.append("swatch_id", selectedSwatch.id);
      formData.append("aspect_ratio", aspectRatio);
      formData.append("image_size", imageSize);
      if (feedback.trim()) {
        formData.append("feedback", feedback.trim());
      }

      const response = await fetch(`${backendUrl}/api/refabrication/generate`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || "Refabrication engine failed.");
      }

      const data = await response.json();
      setFinalImage(data.image);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  }, [baseImage, selectedSwatch, feedback, backendUrl, aspectRatio, imageSize]);

  const handleReset = () => {
    setBaseImage(null);
    setFinalImage(null);
    setError(null);
    setFeedback("");
    setAspectRatio("1:1");
    setImageSize("2K");
    setCustomSwatchFiber("");
    setCustomSwatchGsm("");
    if (swatches.length > 0) {
      setSelectedSwatch(swatches[0]);
    }
  };

  // Drag handlers for Comparison Slider
  const handleMouseMove = useCallback((e: MouseEvent | React.MouseEvent) => {
    if (!isDragging) return;
    if (!containerRef.current) return;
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

  // Touch triggers
  useEffect(() => {
    if (isDragging) {
      const handleTouchMove = (e: TouchEvent) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        const clientX = e.touches[0].clientX;
        const x = clientX - rect.left;
        const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
        setSliderPosition(percentage);
      };
      const handleTouchEnd = () => setIsDragging(false);
      
      window.addEventListener("touchmove", handleTouchMove, { passive: true });
      window.addEventListener("touchend", handleTouchEnd);
      return () => {
        window.removeEventListener("touchmove", handleTouchMove);
        window.removeEventListener("touchend", handleTouchEnd);
      };
    }
  }, [isDragging]);

  const categories = ["All", "Leathers", "Fabrics", "Woods", "Metals", "Custom Swatches"];
  
  const filteredSwatches = swatches.filter((s) => {
    if (activeCategory === "All") return true;
    if (activeCategory === "Custom Swatches") return s.id.startsWith("custom_swatch_");
    return s.category === activeCategory;
  });

  const canGenerate = baseImage && selectedSwatch && !isLoading;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
      
      {/* Decorative Glow Ambient Layer */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-64 bg-gradient-to-r from-blue-500/10 via-indigo-600/10 to-purple-500/10 blur-3xl pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
        
        {/* Local Dashboard Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-200/60 dark:border-slate-800/80 pb-6 mb-8 gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 dark:from-white dark:via-blue-100 dark:to-indigo-300">
              Interactive Refabrication Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-3xl">
              Parameterize custom swatches using <span className="font-semibold text-slate-900 dark:text-white">Gemini Flash Lite</span>, then perform deep texture replacement on product designs using <span className="font-semibold text-slate-900 dark:text-white">Gemini Flash Image</span>.
            </p>
          </div>

          <div className="flex gap-2 shrink-0 items-center">
            {adminKey ? (
              <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 p-1.5 pl-3 rounded-xl shadow-sm">
                <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span className="text-[11px] font-black text-amber-700 dark:text-amber-300 uppercase tracking-wider">
                  Admin Active
                </span>
                <button
                  onClick={() => setShowPendingOnly(!showPendingOnly)}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition ${
                    showPendingOnly 
                      ? "bg-amber-600 text-white shadow-sm" 
                      : "bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 hover:bg-amber-200"
                  }`}
                >
                  {showPendingOnly ? "Viewing Queue" : `Review Queue (${pendingSwatches.length})`}
                </button>
                <button
                  onClick={handleAdminLogout}
                  title="Logout Admin"
                  className="p-1 text-amber-600 hover:text-amber-800 dark:text-amber-400 hover:bg-amber-200/50 rounded-lg transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsAdminModalOpen(true)}
                className="px-3.5 py-2.5 text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/80 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-900/60 transition shadow-sm active:scale-95 flex items-center gap-1.5"
              >
                <Key className="w-3.5 h-3.5" /> Admin Login
              </button>
            )}

            <button 
              onClick={handleReset}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-850 transition shadow-sm active:scale-95 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reset Catalog
            </button>
          </div>
        </header>

        {/* Dynamic Success Notification */}
        {isSuccessNotificationVisible && (
          <div className="mb-6 max-w-md mx-auto bg-emerald-50 border border-emerald-250 text-emerald-800 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-400 rounded-2xl p-4 flex items-center gap-3.5 shadow-lg shadow-emerald-500/5 animate-in fade-in slide-in-from-top-4 duration-300">
            <CheckCircle className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="text-xs font-semibold">
              Material swatch parsed & parameterized successfully! Added to custom catalogs.
            </div>
          </div>
        )}

        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT COLUMN: Controls Panel */}
          <section className="lg:col-span-5 space-y-6">
            
            {/* Step 1: Base Product Photo Uploader & Sample Gallery */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px] font-extrabold">1</span>
                  Source Reference Product
                </h2>
                {baseImage && (
                  <button 
                    onClick={() => setBaseImage(null)}
                    className="text-[10px] font-bold text-blue-500 hover:text-blue-600 dark:hover:text-blue-400 uppercase tracking-wider transition-colors"
                  >
                    Change Product
                  </button>
                )}
              </div>

              {!baseImage ? (
                <>
                  {/* Tab Switcher */}
                  <div className="flex bg-slate-100 dark:bg-slate-950 rounded-xl p-0.5 border border-slate-200/50 dark:border-slate-800/80">
                    <button
                      onClick={() => setActiveProductSource("upload")}
                      className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wide transition ${
                        activeProductSource === "upload"
                          ? "bg-white dark:bg-slate-900 text-blue-500 shadow-sm"
                          : "text-slate-450 hover:text-slate-650 dark:hover:text-slate-350"
                      }`}
                    >
                      Upload Photo
                    </button>
                    <button
                      onClick={() => setActiveProductSource("gallery")}
                      className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-wide transition ${
                        activeProductSource === "gallery"
                          ? "bg-white dark:bg-slate-900 text-blue-500 shadow-sm"
                          : "text-slate-450 hover:text-slate-655 dark:hover:text-slate-350"
                      }`}
                    >
                      Select from Gallery
                    </button>
                  </div>

                  {activeProductSource === "upload" ? (
                    <FileDropzone
                      onFileUpload={handleProductUpload}
                      preview={undefined}
                      title="reference product"
                    />
                  ) : (
                    /* Sample Product Gallery Grid */
                    <div className="space-y-2 animate-in fade-in duration-200">
                      {sampleProducts.length > 0 ? (
                        <div className="grid grid-cols-4 gap-2.5">
                          {sampleProducts.map((sample) => {
                            const isSelected = false;
                            const sampleUrl = getAssetUrl(sample.url);
                            return (
                              <button
                                key={sample.id}
                                onClick={() => handleSelectSample(sample)}
                                className={`group relative aspect-square rounded-xl overflow-hidden border-2 transition-all duration-200 ${
                                  isSelected
                                    ? "border-blue-500 ring-2 ring-blue-500/20 scale-102"
                                    : "border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600"
                                }`}
                                title={sample.name}
                              >
                                <img 
                                  src={sampleUrl} 
                                  alt={sample.name} 
                                  className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                                  onError={(e) => {
                                    // Replace broken image with SVG data URI placeholder
                                    e.currentTarget.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'><rect width='100%' height='100%' fill='%231e293b'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-size='10'>Product</text></svg>";
                                  }}
                                />
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-3.5 text-center text-[10px] text-slate-400 leading-relaxed bg-slate-50/50 dark:bg-slate-950/20">
                          <p className="font-semibold text-slate-550 dark:text-slate-400 mb-0.5">Gallery Empty</p>
                          Place your product images inside <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-900 rounded font-mono text-[9px]">backend/uploads/sample_products/</code> directory to populate this catalog.
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                /* Selected Base Image Preview */
                <FileDropzone
                  onFileUpload={handleProductUpload}
                  preview={baseImage.preview}
                  title="reference product"
                />
              )}
            </div>

            {/* Step 2: Swatches Catalog & Details */}
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 flex items-center justify-center text-[10px] font-extrabold">2</span>
                  Choose Material Swatch
                </h2>

                {adminKey && pendingSwatches.length > 0 && (
                  <button
                    onClick={() => setShowPendingOnly(!showPendingOnly)}
                    className={`px-3 py-1 rounded-full text-[10px] font-extrabold tracking-wide transition flex items-center gap-1.5 ${
                      showPendingOnly
                        ? "bg-amber-500 text-white shadow-sm ring-2 ring-amber-500/30 animate-pulse"
                        : "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 hover:bg-amber-100 border border-amber-200 dark:border-amber-800/60"
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Review Queue ({pendingSwatches.length})</span>
                  </button>
                )}
              </div>

              {/* Swatch Categories Filters */}
              {!showPendingOnly ? (
                <div className="flex flex-wrap gap-1 mb-4 border-b border-slate-150 dark:border-slate-800/80 pb-3">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold tracking-wide transition ${
                        activeCategory === cat
                          ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex justify-between items-center mb-4 bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5 px-3.5">
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 text-[11px] font-bold">
                    <Eye className="w-4 h-4 text-amber-500" />
                    <span>Reviewing Pending Swatches (Hidden from public users)</span>
                  </div>
                  <button
                    onClick={() => setShowPendingOnly(false)}
                    className="text-[10px] font-extrabold text-amber-600 hover:text-amber-800 dark:text-amber-400 uppercase tracking-wider"
                  >
                    Back to Public Catalog
                  </button>
                </div>
              )}

              {/* Swatches Grid */}
              <div className="grid grid-cols-6 gap-2.5 mb-5">
                {(!showPendingOnly ? filteredSwatches : pendingSwatches).map((s) => {
                  const imgUrl = s.associated_file ? getAssetUrl(s.associated_file) : null;
                  const isSelected = selectedSwatch?.id === s.id;
                  const isCustom = s.id.startsWith("custom_swatch_");
                  const isPending = s.status === "pending" || showPendingOnly;
                  return (
                    <div key={s.id} className="relative group/swatch aspect-square">
                      <button
                        onClick={() => {
                          setSelectedSwatch(s);
                          setFinalImage(null);
                          setShowMaterialPrompt(false);
                        }}
                        className={`w-full h-full rounded-xl relative overflow-hidden border-2 transition duration-205 hover:scale-105 active:scale-95 ${
                          isSelected
                            ? "ring-4 ring-indigo-500/20 border-indigo-500 shadow-md scale-102"
                            : "border-slate-200 dark:border-slate-800 hover:border-slate-400"
                        }`}
                        title={s.name}
                      >
                        <div className="w-full h-full relative" style={{ backgroundColor: s.color_hex }}>
                          {imgUrl && (
                            <img 
                              src={imgUrl} 
                              alt={s.name} 
                              className="w-full h-full object-cover absolute inset-0"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          )}
                        </div>
                        {isSelected && (
                          <div className="absolute inset-0 bg-indigo-900/10 flex items-center justify-center">
                            <span className="w-2.5 h-2.5 rounded-full bg-white shadow-md border-2 border-indigo-500"></span>
                          </div>
                        )}
                        {adminKey && isPending && (
                          <div className="absolute top-1 left-1 bg-amber-500 text-white text-[7px] font-black uppercase px-1 rounded shadow-sm">
                            Pending
                          </div>
                        )}
                      </button>

                      {/* Review Mode Action Controls (Admin Only) */}
                      {adminKey && isPending ? (
                        <div className="absolute -top-1 -right-1 flex gap-1 opacity-0 group-hover/swatch:opacity-100 transition-opacity z-10">
                          <button
                            onClick={(e) => handleApproveSwatch(s.id, e)}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-full p-1 shadow-md transition"
                            title="Approve & Publish Swatch to Public Catalog"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => handleDeleteSwatch(s.id, e)}
                            className="bg-red-500 hover:bg-red-600 text-white rounded-full p-1 shadow-md transition"
                            title="Reject & Delete Swatch"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ) : adminKey && isCustom ? (
                        <button
                          onClick={(e) => handleDeleteSwatch(s.id, e)}
                          className="absolute -top-1 -right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 shadow-md opacity-0 group-hover/swatch:opacity-100 transition-opacity z-10"
                          title="Delete Custom Swatch"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      ) : null}
                    </div>
                  );
                })}




                {/* Add Custom Swatch Button inline inside grid */}
                {(activeCategory === "All" || activeCategory === "Custom Swatches") && (
                  <button
                    onClick={() => {
                      setSwatchUploadError(null);
                      setIsUploadModalOpen(true);
                    }}
                    className="w-full aspect-square rounded-xl border-2 border-dashed border-slate-350 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-400 flex flex-col items-center justify-center text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 transition-all duration-200"
                    title="Add Custom Swatch"
                  >
                    <Plus className="w-5 h-5 mb-0.5" />
                    <span className="text-[8px] font-black uppercase tracking-wider">Custom</span>
                  </button>
                )}
              </div>

              {filteredSwatches.length === 0 && (activeCategory !== "All" && activeCategory !== "Custom Swatches") && (
                <div className="text-center py-6 text-xs text-slate-455">No material swatches found.</div>
              )}

              {/* Selected Swatch Description Card */}
              {selectedSwatch && (
                <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-950/45 border border-slate-200/50 dark:border-slate-800/80 animate-in fade-in slide-in-from-top-2 duration-200 space-y-2.5">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-extrabold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                        {selectedSwatch.name}
                        <span className="px-2 py-0.5 rounded text-[8px] uppercase tracking-wide font-black bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400 border border-indigo-200/40 dark:border-indigo-500/10">
                          {selectedSwatch.percentage}
                        </span>
                      </h3>
                      <p className="text-[9px] font-mono text-slate-400 dark:text-slate-500 mt-0.5 uppercase tracking-wider">
                        Composition: {selectedSwatch.fiber_content}
                      </p>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => setShowMaterialPrompt(prev => !prev)}
                    className="text-[9px] font-bold text-indigo-500 hover:text-indigo-650 dark:hover:text-indigo-400 uppercase tracking-wider flex items-center gap-1 transition-colors"
                  >
                    {showMaterialPrompt ? "Hide Material Prompt ▴" : "See Material Prompt ▾"}
                  </button>

                  {showMaterialPrompt && (
                    <div className="text-[10px] text-slate-650 dark:text-slate-400 leading-relaxed max-h-[140px] overflow-y-auto pr-1 space-y-1.5 scrollbar-thin border-t border-slate-100 dark:border-slate-850 pt-2.5 animate-in fade-in duration-200">
                      {selectedSwatch.desc.split("\n").map((line, i) => (
                        <p key={i} className={line.includes(":") ? "font-bold text-slate-900 dark:text-slate-200 mt-2" : "ml-2"}>
                          {line}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Adjustment Prompt Tweaker */}
            {baseImage && selectedSwatch && (
              <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm transition-all duration-300">
                <button
                  onClick={() => setShowPromptTweaker(prev => !prev)}
                  className="w-full flex justify-between items-center text-xs font-black uppercase text-slate-400 dark:text-slate-505 tracking-wider hover:text-slate-600 dark:hover:text-slate-350 transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-blue-400" /> Adjust Refabrication Prompt
                  </span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-250 ${showPromptTweaker ? 'rotate-180' : ''}`} />
                </button>
                
                {showPromptTweaker && (
                  <div className="mt-3.5 animate-in fade-in slide-in-from-top-2 duration-200">
                    <textarea
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-3.5 text-xs focus:ring-2 focus:ring-blue-500 outline-none h-20 resize-none transition-all"
                      placeholder="Modify rendering constraints (e.g. 'Stain the walnut wood dark espresso' or 'Smooth out the pebble leather bumps')"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                    />
                  </div>
                )}
              </div>
            )}

          </section>

          {/* RIGHT COLUMN: Studio Canvas Workbench */}
          <section className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex flex-col justify-between relative overflow-hidden min-h-[600px] max-h-[720px]">
            
            {/* Grid Blueprint Overlay */}
            <div className="absolute inset-0 opacity-[0.015] dark:opacity-[0.035] pointer-events-none" 
                 style={{ backgroundImage: 'radial-gradient(#3b82f6 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
            </div>

            <div className="flex justify-between items-center mb-6 relative z-10">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-yellow-500" />
                Refabrication Canvas
              </h2>

              {finalImage && baseImage && (
                <div className="flex items-center gap-1.5 bg-slate-100/80 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-850 px-2 py-1 rounded-xl">
                  <Zap className="w-3 h-3 text-indigo-500 animate-pulse" />
                  <span className="text-[10px] text-slate-550 dark:text-slate-400 font-bold uppercase tracking-wider">
                    Drag handle to compare
                  </span>
                </div>
              )}
            </div>

            {/* Main Image Rendering Showcase Area */}
            <div className="flex-1 flex items-center justify-center relative z-10 p-2 overflow-hidden bg-slate-50/50 dark:bg-slate-950/30 rounded-2xl border border-slate-100 dark:border-slate-900 max-h-[500px]">
              
              {/* Laser Scanning Animation Bar (renders during Gemini Execution) */}
              {isLoading && (
                <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_12px_#22d3ee] animate-laser z-20 pointer-events-none"></div>
              )}

              {isLoading ? (
                <div className="text-center p-6">
                  <div className="relative mb-6">
                    <div className="w-16 h-16 border-4 border-indigo-100 border-t-indigo-500 rounded-full animate-spin mx-auto"></div>
                    <Layers className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-indigo-500 w-6 h-6 animate-pulse" />
                  </div>
                  <p className="text-base font-bold text-slate-800 dark:text-slate-100">{loadingMessage}</p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
                    Analyzing product shape geometry, brand marks, and stitching lines to replace texture realistically...
                  </p>
                </div>
              ) : error ? (
                <div className="text-center text-rose-500 max-w-md p-6 bg-rose-50 dark:bg-rose-950/10 rounded-2xl border border-rose-250 dark:border-rose-950/25">
                  <h3 className="font-bold text-sm mb-1 flex items-center justify-center gap-1.5">
                    <Zap className="w-4 h-4 text-rose-500" />
                    Fabrication Engine Incomplete
                  </h3>
                  <p className="text-xs leading-relaxed">{error}</p>
                </div>
              ) : finalImage && baseImage ? (
                
                /* BEFORE / AFTER SLIDER WORKBENCH */
                <div 
                  ref={containerRef}
                  className="relative w-full max-w-[460px] flex items-center justify-center select-none overflow-hidden rounded-xl bg-slate-900/5 dark:bg-slate-900/20 max-h-[460px]"
                  style={{ aspectRatio: aspectRatio.replace(":", " / ") }}
                >
                  
                  {/* Under Image: Refabricated Output (Final) */}
                  <img 
                    src={finalImageUrl || undefined} 
                    alt="Refabricated Output" 
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none" 
                  />

                  {/* Over Image: Original Base Image Container */}
                  <div 
                    className="absolute inset-0 overflow-hidden pointer-events-none"
                    style={{ width: `${sliderPosition}%` }}
                  >
                    <img 
                      src={baseImage.preview} 
                      alt="Original Reference" 
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      style={{ width: containerRef.current?.getBoundingClientRect().width || "460px", maxWidth: "460px" }}
                    />
                    <div className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur-sm px-2.5 py-1 rounded text-white text-[9px] font-black tracking-wider uppercase z-20">
                      Original Reference
                    </div>
                  </div>

                  <div className="absolute top-4 right-4 bg-blue-600/90 backdrop-blur-sm px-2.5 py-1 rounded text-white text-[9px] font-black tracking-wider uppercase z-20 pointer-events-none">
                    Refabricated View
                  </div>

                  {/* Interactive Slider Divider Handle */}
                  <div 
                    className="absolute inset-y-0 w-6 -ml-3 z-30 cursor-ew-resize flex items-center justify-center"
                    style={{ left: `${sliderPosition}%` }}
                    onMouseDown={handleMouseDown}
                    onTouchStart={handleTouchStart}
                  >
                    {/* Visible Divider Line */}
                    <div className="w-0.5 h-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)] pointer-events-none"></div>
                    <div className="absolute w-8 h-8 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 border border-slate-200 shadow-xl flex items-center justify-center cursor-ew-resize select-none pointer-events-none">
                      <ChevronsLeftRight className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Download Action Float Button */}
                  <a
                    href={finalImageUrl || undefined}
                    download={`refabrication-${selectedSwatch?.id}-${Date.now()}.png`}
                    className="absolute bottom-4 right-4 bg-slate-900/80 hover:bg-slate-900 text-white p-3 rounded-full shadow-lg transition-transform transform hover:scale-110 z-40 border border-white/10"
                    title="Download Refabricated Product"
                  >
                    <Download className="w-4 h-4" />
                  </a>

                </div>

              ) : baseImage ? (
                <div 
                  className="relative w-full max-w-[460px] flex items-center justify-center max-h-[460px] rounded-xl bg-slate-900/5 dark:bg-slate-900/20"
                  style={{ aspectRatio: aspectRatio.replace(":", " / ") }}
                >
                  <img 
                    src={baseImage.preview} 
                    alt="Base Reference Product" 
                    className="w-full h-full object-contain rounded-xl shadow-md border border-slate-200/50 dark:border-slate-800 opacity-95" 
                  />
                  <div className="absolute top-4 left-4 bg-slate-950/80 backdrop-blur-sm px-3 py-1.5 rounded-lg text-white text-[9px] font-black tracking-wider uppercase">
                    Base Reference Image Loaded
                  </div>
                </div>
              ) : (
                <div className="text-center p-8">
                  <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-blue-100 dark:border-blue-900/30">
                    <ImageIcon className="h-6 w-6 text-blue-500/50 dark:text-blue-400/40" />
                  </div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Refabrication Canvas Idle</p>
                  <p className="text-[11px] text-slate-450 dark:text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
                    Select a sample product from the gallery (or upload a custom photo), pick a swatch material, and run refabrication!
                  </p>
                </div>
              )}
            </div>

            {/* Bottom Action Control Bar */}
            <div className="border-t border-slate-100 dark:border-slate-850 pt-5 mt-5 flex flex-col lg:flex-row items-center justify-between gap-4 relative z-10">
              <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                <div className="flex items-center gap-1 text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider font-mono">
                  <Sliders className="w-3.5 h-3.5 text-indigo-500" />
                  Format:
                </div>
                
                {/* Aspect Ratio Selector */}
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-350 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer transition-all outline-none"
                >
                  <option value="1:1">1:1 (Square)</option>
                  <option value="3:4">3:4 (Portrait)</option>
                  <option value="4:3">4:3 (Landscape)</option>
                  <option value="9:16">9:16 (Vertical)</option>
                  <option value="16:9">16:9 (Widescreen)</option>
                  <option value="2:3">2:3 (Portrait)</option>
                  <option value="3:2">3:2 (Landscape)</option>
                  <option value="21:9">21:9 (Cinematic)</option>
                </select>

                {/* Resolution Selector */}
                <select
                  value={imageSize}
                  onChange={(e) => setImageSize(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-350 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer transition-all outline-none"
                >
                  <option value="1K">1K (Standard)</option>
                  <option value="2K">2K (High-Res)</option>
                  <option value="4K">4K (Ultra-Res)</option>
                </select>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <button
                  onClick={handleGenerate}
                  disabled={!canGenerate}
                  className="w-full sm:w-auto px-8 py-3.5 text-xs font-black uppercase tracking-wider text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-xl shadow-lg hover:shadow-indigo-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all transform active:scale-97 flex items-center justify-center gap-2"
                >
                  <Sparkles className="h-4 w-4" />
                  Run Refabrication Engine
                </button>
              </div>
            </div>

          </section>

        </main>
      </div>

      {/* DYNAMIC SWATCH PARAMETERIZER MODAL POPUP */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 max-w-md w-full rounded-3xl p-6 shadow-2xl relative z-60 animate-in zoom-in-95 duration-200 space-y-4">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2 uppercase tracking-wider">
                <Palette className="w-4 h-4 text-indigo-500" />
                Parameterize Custom Swatch
              </h3>
              <button 
                onClick={() => setIsUploadModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Upload a snapshot of your physical material. Gemini will analyze its specs (color code, texture nap, drape, and grain) and register it in the catalog.
            </p>

            {/* Modal Inputs */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Swatch Name</label>
                <input
                  type="text"
                  placeholder="e.g. Brushed Tobacco Nubuck"
                  className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none transition"
                  value={customSwatchName}
                  onChange={(e) => setCustomSwatchName(e.target.value)}
                  disabled={isUploadingSwatch}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Composition</label>
                  <input
                    type="text"
                    placeholder="e.g. 100% Linen"
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none transition outline-none"
                    value={customSwatchFiber}
                    onChange={(e) => setCustomSwatchFiber(e.target.value)}
                    disabled={isUploadingSwatch}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Weight (GSM)</label>
                  <input
                    type="text"
                    placeholder="e.g. 240"
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none transition outline-none"
                    value={customSwatchGsm}
                    onChange={(e) => setCustomSwatchGsm(e.target.value)}
                    disabled={isUploadingSwatch}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Upload Swatch Texture Image</label>
                <FileDropzone
                  onFileUpload={handleCustomSwatchUpload}
                  title="custom swatch"
                  isMini={true}
                />
              </div>

              {isUploadingSwatch && (
                <div className="flex items-center justify-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 py-3 font-medium bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl border border-indigo-100/40 dark:border-indigo-900/10">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  Generating material telemetry via Gemini...
                </div>
              )}

              {swatchUploadError && (
                <div className="text-[11px] text-rose-500 font-semibold p-2.5 bg-rose-50 dark:bg-rose-950/15 rounded-xl border border-rose-100 dark:border-rose-950/10">
                  {swatchUploadError}
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* Admin Authorization Modal */}
      {isAdminModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-2xl space-y-5">
            <button 
              onClick={() => setIsAdminModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Admin Authorization</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Enter Admin Key to manage & approve permanent swatches</p>
              </div>
            </div>

            <form onSubmit={handleAdminLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Admin Security Key</label>
                <div className="relative">
                  <Key className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="password"
                    placeholder="Enter admin security key"
                    className="w-full text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2.5 focus:ring-2 focus:ring-amber-500 outline-none transition"
                    value={adminKeyInput}
                    onChange={(e) => setAdminKeyInput(e.target.value)}
                    autoFocus
                  />
                </div>
              </div>

              {adminAuthError && (
                <div className="text-[11px] font-semibold text-rose-500 bg-rose-50 dark:bg-rose-950/20 p-3 rounded-xl border border-rose-200 dark:border-rose-900/20 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  {adminAuthError}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAdminModalOpen(false)}
                  className="w-full py-2.5 text-xs font-bold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAdminAuthenticating}
                  className="w-full py-2.5 text-xs font-bold text-white bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 rounded-xl transition shadow-md active:scale-95 flex items-center justify-center gap-1.5"
                >
                  {isAdminAuthenticating ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  Authenticate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
