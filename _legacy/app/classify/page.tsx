"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import {
  Upload,
  Camera,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Recycle,
  Trash2,
  Flame,
  Package,
  X,
  Info,
  Sparkles,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Link from "next/link";

// ── Type config ────────────────────────────────────────────────
const wasteTypes: Record<
  string,
  { icon: React.ElementType; color: string; bg: string; border: string; label: string }
> = {
  recyclable: {
    icon: Recycle,
    color: "text-blue-400",
    bg: "bg-blue-400/10",
    border: "border-blue-400/30",
    label: "Recyclable",
  },
  organic: {
    icon: Package,
    color: "text-green-400",
    bg: "bg-green-400/10",
    border: "border-green-400/30",
    label: "Organic / Compostable",
  },
  hazardous: {
    icon: AlertTriangle,
    color: "text-red-400",
    bg: "bg-red-400/10",
    border: "border-red-400/30",
    label: "Hazardous Waste",
  },
  general: {
    icon: Trash2,
    color: "text-gray-400",
    bg: "bg-gray-400/10",
    border: "border-gray-400/30",
    label: "General Waste",
  },
  ewaste: {
    icon: Flame,
    color: "text-orange-400",
    bg: "bg-orange-400/10",
    border: "border-orange-400/30",
    label: "E-Waste",
  },
};

// ── Sample items for demo ──────────────────────────────────────
const sampleItems = [
  { label: "Plastic Bottle", emoji: "🍶" },
  { label: "Food Scraps", emoji: "🥗" },
  { label: "Old Battery", emoji: "🔋" },
  { label: "Cardboard Box", emoji: "📦" },
  { label: "Electronics", emoji: "💻" },
];

interface ClassifyResult {
  type: string;
  item: string;
  confidence: number;
  instructions: string[];
  points: number;
  impact: string;
}

export default function ClassifyPage() {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<ClassifyResult | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [pointsEarned, setPointsEarned] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Dropzone ───────────────────────────────────────────────
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    setImageFile(file);
    setResult(null);
    setIsDemo(false);
    setPointsEarned(false);
    setError(null);
    const reader = new FileReader();
    reader.onload = (e) =>
      setImagePreview(e.target?.result as string);
    reader.readAsDataURL(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [] },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setResult(null);
    setError(null);
    setPointsEarned(false);
  };

  // ── Call classify API ──────────────────────────────────────
  const analyzeWaste = async () => {
    if (!imageFile) return;
    setAnalyzing(true);
    setError(null);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(imageFile);
      });

      const base64 = dataUrl.split(",")[1];

      const response = await fetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: imageFile.type,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setResult(data.result);
        setIsDemo(data.demo ?? true);
      } else {
        setError(data.error || "Classification failed. Please try again.");
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  const type = result ? wasteTypes[result.type] : null;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 pt-28 pb-16">
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-2 text-green-400 text-sm font-medium mb-3">
            <Sparkles className="w-4 h-4" />
            Powered by Google Gemini AI
          </div>
          <h1 className="text-4xl font-bold mb-2">AI Waste Classifier</h1>
          <p className="text-gray-400 max-w-xl">
            Upload a photo of any waste item and our AI instantly identifies the
            type and guides you on proper disposal — earning you EcoPoints.
          </p>
        </div>

        {/* Sample items */}
        <div className="flex flex-wrap gap-2 mb-8">
          <span className="text-sm text-gray-500 self-center">Try classifying:</span>
          {sampleItems.map((item) => (
            <div
              key={item.label}
              className="bg-gray-800/60 border border-gray-700/50 rounded-full px-3 py-1 text-xs text-gray-400 flex items-center gap-1.5"
            >
              {item.emoji} {item.label}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* ── Left: Upload ── */}
          <div>
            {!imagePreview ? (
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-2xl min-h-[320px] flex flex-col items-center justify-center text-center cursor-pointer transition-all p-8 ${
                  isDragActive
                    ? "border-green-400 bg-green-400/5"
                    : "border-gray-700 hover:border-green-500/60 hover:bg-green-500/3"
                }`}
              >
                <input {...getInputProps()} />
                <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-5 mb-5">
                  <Upload className="w-9 h-9 text-green-400" />
                </div>
                <p className="text-gray-200 font-semibold text-lg mb-1">
                  {isDragActive
                    ? "Drop your image here!"
                    : "Drop an image here"}
                </p>
                <p className="text-gray-500 text-sm mb-4">
                  or click to browse your files
                </p>
                <p className="text-gray-600 text-xs">
                  Supports JPG, PNG, WEBP · Max 10MB
                </p>
              </div>
            ) : (
              <div className="relative">
                <div className="relative bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden min-h-[280px] flex items-center justify-center">
                  <img
                    src={imagePreview}
                    alt="Waste to classify"
                    className="max-h-72 w-full object-contain"
                  />
                  <button
                    onClick={clearImage}
                    className="absolute top-3 right-3 bg-gray-900/80 hover:bg-red-500/80 border border-gray-700 rounded-full p-1.5 transition-colors"
                    aria-label="Remove image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2 text-center">
                  {imageFile?.name} · {((imageFile?.size ?? 0) / 1024).toFixed(0)} KB
                </p>
              </div>
            )}

            {/* Analyze button */}
            {imagePreview && !analyzing && (
              <button
                onClick={analyzeWaste}
                className="w-full mt-4 bg-green-500 hover:bg-green-400 text-black font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
              >
                <Camera className="w-5 h-5" />
                Classify with AI
              </button>
            )}

            {analyzing && (
              <div className="w-full mt-4 bg-green-800/40 border border-green-700/30 text-green-300 py-4 rounded-xl flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin" />
                Analyzing with Gemini AI...
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-red-300 text-sm">{error}</p>
              </div>
            )}
          </div>

          {/* ── Right: Results ── */}
          <div>
            {!result && !analyzing && (
              <div className="bg-gray-900/60 border border-gray-800 rounded-2xl min-h-[320px] flex flex-col items-center justify-center text-center p-8">
                <div className="bg-gray-800/60 rounded-2xl p-5 mb-4">
                  <Recycle className="w-10 h-10 text-gray-600" />
                </div>
                <p className="text-gray-500 font-medium">
                  Upload an image to get started
                </p>
                <p className="text-gray-600 text-sm mt-1">
                  Results and disposal instructions appear here
                </p>
              </div>
            )}

            {analyzing && (
              <div className="bg-gray-900/60 border border-gray-800 rounded-2xl min-h-[320px] flex flex-col items-center justify-center text-center p-8">
                <div className="relative mb-5">
                  <div className="bg-green-500/10 rounded-2xl p-5">
                    <Loader2 className="w-10 h-10 text-green-400 animate-spin" />
                  </div>
                  <div className="absolute -top-1 -right-1 bg-green-500 rounded-full w-3 h-3 animate-pulse" />
                </div>
                <p className="text-gray-200 font-semibold text-lg mb-1">
                  AI is analyzing...
                </p>
                <p className="text-gray-500 text-sm">
                  Identifying waste type and generating instructions
                </p>
              </div>
            )}

            {result && type && (
              <div
                className={`bg-gray-900 border ${type.border} rounded-2xl overflow-hidden`}
              >
                {/* Demo badge */}
                {isDemo && (
                  <div className="bg-yellow-500/10 border-b border-yellow-500/20 px-5 py-2.5 flex items-center gap-2">
                    <Info className="w-4 h-4 text-yellow-400" />
                    <span className="text-xs text-yellow-400">
                      Demo mode — Add GEMINI_API_KEY for real AI analysis
                    </span>
                  </div>
                )}

                <div className="p-6">
                  {/* Type header */}
                  <div
                    className={`${type.bg} border ${type.border} rounded-xl p-4 flex items-center gap-3 mb-5`}
                  >
                    <div className={`${type.bg} rounded-xl p-2.5 border ${type.border}`}>
                      <type.icon className={`w-6 h-6 ${type.color}`} />
                    </div>
                    <div className="flex-1">
                      <div className={`font-bold text-sm ${type.color}`}>
                        {type.label}
                      </div>
                      <div className="text-white font-semibold">{result.item}</div>
                    </div>
                    <div className="text-right">
                      <div className={`font-bold text-xl ${type.color}`}>
                        {result.confidence}%
                      </div>
                      <div className="text-gray-500 text-xs">confidence</div>
                    </div>
                  </div>

                  {/* Instructions */}
                  <h3 className="font-semibold text-sm text-gray-300 uppercase tracking-wider mb-3">
                    Disposal Instructions
                  </h3>
                  <ul className="space-y-2 mb-5">
                    {result.instructions.map((step, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-sm text-gray-400"
                      >
                        <span
                          className={`${type.color} font-bold text-xs mt-0.5 w-4 flex-shrink-0`}
                        >
                          {i + 1}.
                        </span>
                        {step}
                      </li>
                    ))}
                  </ul>

                  {/* Points + Impact */}
                  <div className="grid grid-cols-2 gap-3 mb-5">
                    <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-3 text-center">
                      <div className="text-2xl font-black text-green-400">
                        +{result.points}
                      </div>
                      <div className="text-xs text-gray-400">EcoPoints Earned</div>
                    </div>
                    <div className="bg-teal-500/10 border border-teal-500/20 rounded-xl p-3 text-center">
                      <div className="text-sm font-bold text-teal-400 leading-snug">
                        {result.impact}
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        Environmental Impact
                      </div>
                    </div>
                  </div>

                  {/* Claim button */}
                  {!pointsEarned ? (
                    <button
                      onClick={() => setPointsEarned(true)}
                      className="w-full bg-green-500 hover:bg-green-400 text-black font-bold py-3 rounded-xl transition-all hover:scale-[1.02]"
                    >
                      Claim +{result.points} EcoPoints 🎉
                    </button>
                  ) : (
                    <div className="flex items-center justify-center gap-2 text-green-400 font-semibold py-3 bg-green-500/10 border border-green-500/20 rounded-xl">
                      <CheckCircle className="w-5 h-5" />
                      Points Claimed! Great work, Eco Warrior!
                    </div>
                  )}

                  {/* Try again */}
                  <button
                    onClick={clearImage}
                    className="w-full mt-3 text-gray-500 hover:text-gray-300 text-sm py-2 transition-colors"
                  >
                    ← Classify another item
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info section */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: "🤖",
              title: "Powered by Gemini",
              desc: "Google's latest AI model delivers highly accurate waste identification.",
            },
            {
              icon: "🔒",
              title: "Privacy First",
              desc: "Your images are processed instantly and never stored on our servers.",
            },
            {
              icon: "⚡",
              title: "Instant Results",
              desc: "Get classification results and disposal guidance in under 3 seconds.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-gray-900/50 border border-gray-800/50 rounded-xl p-4 flex items-start gap-3"
            >
              <span className="text-2xl">{item.icon}</span>
              <div>
                <div className="font-semibold text-sm">{item.title}</div>
                <div className="text-gray-500 text-xs mt-1 leading-relaxed">
                  {item.desc}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
