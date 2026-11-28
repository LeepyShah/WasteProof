"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import { Crown, Trophy, Award, TrendingUp, TrendingDown, Minus, Star } from "lucide-react";

const allTimeData = [
  { rank: 1, name: "Priya Sharma", avatar: "PS", points: 8450, level: 15, badges: 12, change: "+3", streak: 45 },
  { rank: 2, name: "Rahul Verma", avatar: "RV", points: 7820, level: 14, badges: 10, change: "+1", streak: 38 },
  { rank: 3, name: "Anita Krishnan", avatar: "AK", points: 7340, level: 13, badges: 11, change: "0", streak: 29 },
  { rank: 4, name: "Suresh Patel", avatar: "SP", points: 6890, level: 12, badges: 9, change: "+2", streak: 21 },
  { rank: 5, name: "Meera Singh", avatar: "MS", points: 6450, level: 12, badges: 8, change: "-1", streak: 17 },
  { rank: 6, name: "Arjun Nair", avatar: "AN", points: 5970, level: 11, badges: 7, change: "+4", streak: 14 },
  { rank: 7, name: "Kavya Reddy", avatar: "KR", points: 5420, level: 10, badges: 8, change: "-2", streak: 11 },
  { rank: 8, name: "Deepak Kumar", avatar: "DK", points: 4890, level: 9, badges: 6, change: "0", streak: 8 },
  { rank: 9, name: "Nisha Joshi", avatar: "NJ", points: 4320, level: 9, badges: 5, change: "+1", streak: 7 },
  { rank: 10, name: "Vikram Shah", avatar: "VS", points: 3870, level: 8, badges: 4, change: "-1", streak: 5 },
];

const weeklyData = [
  { rank: 1, name: "Arjun Nair", avatar: "AN", points: 480, level: 11, badges: 7, change: "+5", streak: 14 },
  { rank: 2, name: "Priya Sharma", avatar: "PS", points: 455, level: 15, badges: 12, change: "-1", streak: 45 },
  { rank: 3, name: "Kavya Reddy", avatar: "KR", points: 410, level: 10, badges: 8, change: "+2", streak: 11 },
  { rank: 4, name: "Nisha Joshi", avatar: "NJ", points: 390, level: 9, badges: 5, change: "+3", streak: 7 },
  { rank: 5, name: "Deepak Kumar", avatar: "DK", points: 365, level: 9, badges: 6, change: "0", streak: 8 },
  { rank: 6, name: "Rahul Verma", avatar: "RV", points: 340, level: 14, badges: 10, change: "-2", streak: 38 },
  { rank: 7, name: "Suresh Patel", avatar: "SP", points: 320, level: 12, badges: 9, change: "-1", streak: 21 },
  { rank: 8, name: "Meera Singh", avatar: "MS", points: 290, level: 12, badges: 8, change: "0", streak: 17 },
  { rank: 9, name: "Anita Krishnan", avatar: "AK", points: 265, level: 13, badges: 11, change: "-2", streak: 29 },
  { rank: 10, name: "Vikram Shah", avatar: "VS", points: 220, level: 8, badges: 4, change: "+1", streak: 5 },
];

const userEntry = {
  rank: 23,
  name: "You",
  avatar: "YO",
  points: 1250,
  level: 7,
  badges: 3,
  change: "+5",
  streak: 3,
};

const tabs = ["Weekly", "Monthly", "All Time"] as const;
type Tab = typeof tabs[number];

const podiumColors = [
  {
    ring: "border-yellow-400",
    bg: "bg-gradient-to-b from-yellow-500 to-yellow-700",
    barBg: "bg-gradient-to-t from-yellow-900/50 to-yellow-800/40 border border-yellow-800/40",
    barH: "h-32",
    textColor: "text-yellow-400",
    icon: Crown,
  },
  {
    ring: "border-gray-400",
    bg: "bg-gray-700",
    barBg: "bg-gray-800/60 border border-gray-700/40",
    barH: "h-20",
    textColor: "text-gray-300",
    icon: Trophy,
  },
  {
    ring: "border-orange-400",
    bg: "bg-orange-900/60",
    barBg: "bg-orange-900/30 border border-orange-900/40",
    barH: "h-16",
    textColor: "text-orange-400",
    icon: Award,
  },
];

// Render rank change indicator
function ChangeIndicator({ change }: { change: string }) {
  if (change === "0") {
    return <span className="text-gray-500 text-xs flex items-center gap-0.5"><Minus className="w-3 h-3" /> —</span>;
  }
  if (change.startsWith("+")) {
    return <span className="text-green-400 text-xs flex items-center gap-0.5"><TrendingUp className="w-3 h-3" /> {change}</span>;
  }
  return <span className="text-red-400 text-xs flex items-center gap-0.5"><TrendingDown className="w-3 h-3" /> {change}</span>;
}

export default function LeaderboardPage() {
  const [activeTab, setActiveTab] = useState<Tab>("All Time");

  const data = activeTab === "Weekly" ? weeklyData : allTimeData;
  const topThree = data.slice(0, 3);
  const rest = data.slice(3);

  const podiumOrder = [topThree[1], topThree[0], topThree[2]]; // 2nd, 1st, 3rd visual order
  const podiumColorOrder = [podiumColors[1], podiumColors[0], podiumColors[2]];
  const podiumRanks = [2, 1, 3];

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 pt-24 pb-16">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-yellow-400/10 border border-yellow-400/20 rounded-full px-4 py-2 text-sm text-yellow-400 mb-5">
            <Crown className="w-4 h-4" />
            Community Champions
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-2">Leaderboard</h1>
          <p className="text-gray-400">
            The most impactful eco-warriors in our community
          </p>
        </div>

        {/* Tabs */}
        <div className="flex justify-center gap-2 mb-10">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${
                activeTab === tab
                  ? "bg-green-500 text-black shadow-lg shadow-green-500/20"
                  : "bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* ── Podium ── */}
        <div className="flex items-end justify-center gap-4 mb-12 px-4">
          {podiumOrder.map((user, i) => {
            const pc = podiumColorOrder[i];
            const rank = podiumRanks[i];
            const PodiumIcon = pc.icon;
            return (
              <div key={user.name} className="text-center flex-1 max-w-[140px]">
                {rank === 1 && (
                  <Crown className="w-7 h-7 text-yellow-400 mx-auto mb-1 animate-pulse-slow" />
                )}
                {/* Avatar */}
                <div
                  className={`${pc.bg} border-2 ${pc.ring} rounded-full w-14 h-14 flex items-center justify-center text-sm font-black mx-auto mb-2 shadow-lg`}
                >
                  {user.avatar}
                </div>
                <div className={`text-sm font-bold ${rank === 1 ? "text-white" : "text-gray-300"} truncate`}>
                  {user.name}
                </div>
                <div className={`text-xs font-bold ${pc.textColor}`}>
                  {user.points.toLocaleString()} pts
                </div>
                <div className="text-xs text-gray-600">🔥 {user.streak}d streak</div>
                {/* Bar */}
                <div
                  className={`${pc.barBg} ${pc.barH} rounded-t-xl mt-3 flex items-end justify-center pb-2`}
                >
                  <span className={`text-2xl font-black ${pc.textColor} opacity-80`}>
                    {rank}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Rank table ── */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden mb-5">
          {rest.map((user, i) => (
            <div
              key={user.rank}
              className={`flex items-center gap-4 px-5 py-4 hover:bg-gray-800/40 transition-colors ${
                i < rest.length - 1 ? "border-b border-gray-800/60" : ""
              }`}
            >
              <span className="text-gray-500 text-sm font-semibold w-6 flex-shrink-0">
                {user.rank}
              </span>
              <div className="bg-gray-800 rounded-full w-10 h-10 flex items-center justify-center text-xs font-bold flex-shrink-0">
                {user.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm truncate">{user.name}</div>
                <div className="text-xs text-gray-500 flex items-center gap-2">
                  <span>Lvl {user.level}</span>
                  <span>·</span>
                  <span>{user.badges} badges</span>
                  <span>·</span>
                  <span>🔥 {user.streak}d</span>
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-sm">{user.points.toLocaleString()}</div>
                <ChangeIndicator change={user.change} />
              </div>
            </div>
          ))}
        </div>

        {/* ── Your rank ── */}
        <div className="bg-green-500/10 border border-green-500/30 rounded-2xl px-5 py-4 flex items-center gap-4">
          <span className="text-green-400 font-black text-sm w-6 flex-shrink-0">
            {userEntry.rank}
          </span>
          <div className="bg-green-500 rounded-full w-10 h-10 flex items-center justify-center text-xs font-black text-black flex-shrink-0">
            {userEntry.avatar}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-sm text-green-300">You</div>
            <div className="text-xs text-green-400/60 flex items-center gap-2">
              <span>Lvl {userEntry.level}</span>
              <span>·</span>
              <span>{userEntry.badges} badges</span>
              <span>·</span>
              <span>🔥 {userEntry.streak}d streak</span>
            </div>
          </div>
          <div className="text-right">
            <div className="font-bold text-green-400">
              {userEntry.points.toLocaleString()}
            </div>
            <span className="text-xs text-green-400 flex items-center justify-end gap-0.5">
              <TrendingUp className="w-3 h-3" /> {userEntry.change} spots this week!
            </span>
          </div>
        </div>

        {/* Motivation */}
        <div className="mt-6 text-center">
          <p className="text-gray-500 text-sm">
            You need{" "}
            <span className="text-green-400 font-bold">
              {(allTimeData[21]?.points ?? 2000) - userEntry.points} more points
            </span>{" "}
            to reach Rank 22. Keep classifying! 🌍
          </p>
        </div>

        {/* Top badges */}
        <div className="mt-10 bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="font-bold mb-4 flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-400" />
            Achievement Showcase
          </h2>
          <div className="flex flex-wrap gap-3">
            {[
              { icon: "🏆", label: "Top Recycler" },
              { icon: "🌍", label: "Planet Saver" },
              { icon: "🔥", label: "30-Day Streak" },
              { icon: "🦸", label: "Green Hero" },
              { icon: "👑", label: "Community Leader" },
              { icon: "⚡", label: "Speed Classifier" },
              { icon: "🌱", label: "First Step" },
              { icon: "♻️", label: "Recycler Pro" },
            ].map((badge) => (
              <div
                key={badge.label}
                className="flex items-center gap-2 bg-gray-800/60 border border-gray-700/50 rounded-full px-3.5 py-1.5 text-sm"
              >
                <span>{badge.icon}</span>
                <span className="text-gray-300 text-xs font-medium">{badge.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
