// Shared TypeScript types for the WasteProof application

export type WasteType = "recyclable" | "organic" | "hazardous" | "general" | "ewaste";

export type PickupStatus = "scheduled" | "collected" | "cancelled";

export type IssueStatus = "reported" | "in-progress" | "resolved";

// ── Classify ───────────────────────────────────────────────────
export interface WasteClassificationResult {
  type: WasteType;
  item: string;
  confidence: number;
  instructions: string[];
  points: number;
  impact: string;
}

export interface ClassifyApiResponse {
  success: boolean;
  result?: WasteClassificationResult;
  error?: string;
  demo?: boolean;
}

// ── Schedule ───────────────────────────────────────────────────
export interface PickupSchedule {
  id: string;
  type: WasteType;
  date: string;
  displayDate: string;
  time: string;
  address: string;
  notes?: string;
  status: PickupStatus;
  items?: string[];
  points: number;
  createdAt: string;
}

// ── Community ──────────────────────────────────────────────────
export interface CommunityIssue {
  id: number;
  title: string;
  description: string;
  location: string;
  reporter: string;
  avatar: string;
  time: string;
  upvotes: number;
  comments: number;
  status: IssueStatus;
  category: string;
  imageUrl?: string;
}

// ── Leaderboard ────────────────────────────────────────────────
export interface LeaderboardEntry {
  rank: number;
  name: string;
  avatar: string;
  points: number;
  level: number;
  badges: number;
  change: string;
  streak: number;
  isUser?: boolean;
}

// ── User ───────────────────────────────────────────────────────
export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  earned: boolean;
  earnedAt?: string;
  points: number;
}

export interface UserStats {
  ecoPoints: number;
  level: number;
  itemsClassified: number;
  pickupsScheduled: number;
  co2Saved: number;
  badges: Badge[];
  weeklyPoints: number;
  streak: number;
}

export interface ActivityEntry {
  id: string;
  action: string;
  time: string;
  points: number;
  icon: string;
  type: "classify" | "schedule" | "report" | "visit" | "redeem";
}
