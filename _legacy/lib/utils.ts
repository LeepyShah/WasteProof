import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind CSS classes safely (handles conflicts)
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format large numbers with K/M suffixes
 */
export function formatNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toLocaleString();
}

/**
 * Convert a date to a human-readable "time ago" string
 */
export function timeAgo(date: string | Date): string {
  const seconds = Math.floor(
    (Date.now() - new Date(date).getTime()) / 1000
  );
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks}w ago`;
  return new Date(date).toLocaleDateString();
}

/**
 * Get the Tailwind text color class for a waste type
 */
export function getWasteTypeColor(type: string): string {
  const colors: Record<string, string> = {
    recyclable: "text-blue-400",
    organic: "text-green-400",
    hazardous: "text-red-400",
    general: "text-gray-400",
    ewaste: "text-orange-400",
  };
  return colors[type] ?? "text-gray-400";
}

/**
 * Get the Tailwind background class for a waste type
 */
export function getWasteTypeBg(type: string): string {
  const bgs: Record<string, string> = {
    recyclable: "bg-blue-400/10",
    organic: "bg-green-400/10",
    hazardous: "bg-red-400/10",
    general: "bg-gray-400/10",
    ewaste: "bg-orange-400/10",
  };
  return bgs[type] ?? "bg-gray-400/10";
}

/**
 * Get the Tailwind border class for a waste type
 */
export function getWasteTypeBorder(type: string): string {
  const borders: Record<string, string> = {
    recyclable: "border-blue-400/30",
    organic: "border-green-400/30",
    hazardous: "border-red-400/30",
    general: "border-gray-400/30",
    ewaste: "border-orange-400/30",
  };
  return borders[type] ?? "border-gray-400/30";
}

/**
 * Calculate user level based on total EcoPoints
 * Level formula: level = floor(sqrt(points / 100)) + 1
 */
export function calculateLevel(points: number): number {
  return Math.floor(Math.sqrt(points / 100)) + 1;
}

/**
 * Calculate points required for the next level
 */
export function pointsForNextLevel(currentLevel: number): number {
  return Math.pow(currentLevel, 2) * 100;
}

/**
 * Calculate level progress percentage (0–100)
 */
export function levelProgress(points: number): number {
  const level = calculateLevel(points);
  const currentLevelPoints = Math.pow(level - 1, 2) * 100;
  const nextLevelPoints = pointsForNextLevel(level);
  return Math.round(
    ((points - currentLevelPoints) / (nextLevelPoints - currentLevelPoints)) * 100
  );
}

/**
 * Convert image File to base64 string (data URL)
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Format file size in human-readable units
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Clamp a number between min and max
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
