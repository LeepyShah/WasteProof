"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import {
  Award,
  Recycle,
  Calendar,
  Leaf,
  TrendingUp,
  Star,
  Camera,
  MapPin,
  Users,
  CheckCircle,
  Zap,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import Link from "next/link";

const weeklyData = [
  { day: "Mon", items: 3 },
  { day: "Tue", items: 7 },
  { day: "Wed", items: 2 },
  { day: "Thu", items: 9 },
  { day: "Fri", items: 5 },
  { day: "Sat", items: 12 },
  { day: "Sun", items: 4 },
];

const stats = [
  {
    label: "Total EcoPoints",
    value: "1,250",
    change: "+85 this week",
    icon: Award,
    color: "text-yellow-400",
    bg: "bg-yellow-400/10",
    border: "border-yellow-400/20",
  },
  {
    label: "Items Classified",
    value: "47",
    change: "+12 this week",
    icon: Recycle,
    color: "text-blue-400",
    bg: "bg-blue-400/10",
    border: "border-blue-400/20",
  },
  {
    label: "Pickups Scheduled",
    value: "8",
    change: "2 upcoming",
    icon: Calendar,
    color: "text-purple-400",
    bg: "bg-purple-400/10",
    border: "border-purple-400/20",
  },
  {
    label: "CO₂ Saved",
    value: "23.5kg",
    change: "+3.2kg this week",
    icon: Leaf,
    color: "text-green-400",
    bg: "bg-green-400/10",
    border: "border-green-400/20",
  },
];

const recentActivity = [
  { action: "Classified plastic bottle", time: "2 hours ago", points: 15, icon: "♻️" },
  { action: "Scheduled organic waste pickup", time: "Yesterday", points: 10, icon: "📅" },
  { action: "Reported illegal dumping site", time: "2 days ago", points: 20, icon: "🚨" },
  { action: "Classified e-waste battery", time: "3 days ago", points: 25, icon: "🔋" },
  { action: "Recycling center visit logged", time: "5 days ago", points: 30, icon: "🏭" },
];

const badges = [
  { name: "First Step", description: "Classified first item", earned: true, icon: "🌱" },
  { name: "Eco Warrior", description: "50 items classified", earned: true, icon: "⚔️" },
  { name: "Green Hero", description: "100kg CO₂ saved", earned: false, icon: "🦸" },
  { name: "Community Leader", description: "10 reports resolved", earned: false, icon: "👑" },
  { name: "Recycler Pro", description: "200 items recycled", earned: false, icon: "♻️" },
  { name: "Planet Saver", description: "1000 EcoPoints", earned: true, icon: "🌍" },
];

const quickActions = [
  { label: "Classify Waste", href: "/classify", icon: Camera, color: "bg-green-500/10 hover:bg-green-500/20 text-green-400 border border-green-500/20" },
  { label: "Schedule Pickup", href: "/schedule", icon: Calendar, color: "bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/20" },
  { label: "Report Issue", href: "/community", icon: MapPin, color: "bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 border border-orange-500/20" },
  { label: "Leaderboard", href: "/leaderboard", icon: Users, color: "bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20" },
];

const wasteBreakdown = [
  { type: "Recyclable", count: 22, color: "bg-blue-400", percent: 47 },
  { type: "Organic", count: 13, color: "bg-green-400", percent: 28 },
  { type: "General", count: 8, color: "bg-gray-400", percent: 17 },
  { type: "Hazardous", count: 4, color: "bg-red-400", percent: 8 },
];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-800 border border-gray-700 rounded-xl px-4 py-2">
        <p className="text-white font-medium">{label}</p>
        <p className="text-green-400 text-sm">{payload[0].value} items</p>
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const level = 7;
  const pointsToNextLevel = 1500;
  const currentPoints = 1250;
  const progress = (currentPoints / pointsToNextLevel) * 100;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 pt-24 pb-16">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold">
              Welcome back, Eco Warrior! 👋
            </h1>
            <p className="text-gray-400 mt-1">
              Here&apos;s your sustainability journey today
            </p>
          </div>
          <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-2.5 self-start sm:self-auto">
            <Zap className="w-4 h-4 text-green-400" />
            <span className="text-sm font-semibold text-green-400">
              Level {level} Eco Champion
            </span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className={`bg-gray-900 border ${stat.border} rounded-2xl p-5`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-gray-400 text-sm">{stat.label}</span>
                <div className={`${stat.bg} rounded-xl p-2`}>
                  <stat.icon className={`w-4 h-4 ${stat.color}`} />
                </div>
              </div>
              <div className="text-2xl font-bold">{stat.value}</div>
              <div className="text-xs text-green-400 mt-1.5 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                {stat.change}
              </div>
            </div>
          ))}
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left — Chart + Activity */}
          <div className="lg:col-span-2 space-y-6">

            {/* Weekly Activity Chart */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-bold text-lg">Weekly Activity</h2>
                <span className="text-xs text-gray-500 bg-gray-800 px-3 py-1 rounded-full">
                  Items classified per day
                </span>
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={weeklyData} barSize={36} barCategoryGap="30%">
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#1f2937"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    stroke="#6b7280"
                    tick={{ fontSize: 12, fill: "#6b7280" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="#6b7280"
                    tick={{ fontSize: 12, fill: "#6b7280" }}
                    axisLine={false}
                    tickLine={false}
                    width={24}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
                  <Bar dataKey="items" radius={[6, 6, 0, 0]}>
                    {weeklyData.map((entry, index) => (
                      <Cell
                        key={index}
                        fill={entry.day === "Sat" ? "#22c55e" : "#16a34a"}
                        fillOpacity={entry.day === "Sat" ? 1 : 0.65}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Waste Breakdown */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <h2 className="font-bold text-lg mb-5">Waste Breakdown</h2>
              <div className="space-y-3">
                {wasteBreakdown.map((item) => (
                  <div key={item.type}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-400">{item.type}</span>
                      <span className="text-sm font-medium">
                        {item.count} items ({item.percent}%)
                      </span>
                    </div>
                    <div className="bg-gray-800 rounded-full h-2">
                      <div
                        className={`${item.color} h-2 rounded-full transition-all`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-bold text-lg">Recent Activity</h2>
                <button className="text-sm text-green-400 hover:text-green-300 transition-colors">
                  View all →
                </button>
              </div>
              <div className="space-y-1">
                {recentActivity.map((activity, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between py-3 border-b border-gray-800/60 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{activity.icon}</span>
                      <div>
                        <p className="text-sm font-medium">{activity.action}</p>
                        <p className="text-xs text-gray-500">{activity.time}</p>
                      </div>
                    </div>
                    <div className="text-green-400 text-sm font-bold">
                      +{activity.points} pts
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right sidebar */}
          <div className="space-y-5">

            {/* Level Progress */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="bg-yellow-400/10 border border-yellow-400/20 rounded-xl p-3">
                  <Star className="w-6 h-6 text-yellow-400" />
                </div>
                <div>
                  <div className="font-bold">Level {level}</div>
                  <div className="text-xs text-gray-500">Eco Champion</div>
                </div>
                <div className="ml-auto text-right">
                  <div className="text-xs text-gray-500">Next</div>
                  <div className="text-xs font-semibold">Level {level + 1}</div>
                </div>
              </div>
              <div className="bg-gray-800 rounded-full h-2.5 mb-2">
                <div
                  className="bg-gradient-to-r from-green-500 to-teal-400 h-2.5 rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-gray-500">
                {currentPoints.toLocaleString()} /{" "}
                {pointsToNextLevel.toLocaleString()} pts to Level {level + 1}
              </p>
            </div>

            {/* Quick Actions */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <h2 className="font-bold mb-4">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map((action) => (
                  <Link key={action.href} href={action.href}>
                    <button
                      className={`w-full ${action.color} rounded-xl p-3.5 flex flex-col items-center gap-2 transition-all text-xs font-semibold hover:scale-105`}
                    >
                      <action.icon className="w-5 h-5" />
                      {action.label}
                    </button>
                  </Link>
                ))}
              </div>
            </div>

            {/* Badges */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold">Badges</h2>
                <span className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded-full">
                  3/6 earned
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {badges.map((badge) => (
                  <div
                    key={badge.name}
                    title={`${badge.name}: ${badge.description}`}
                    className={`flex flex-col items-center p-2.5 rounded-xl border transition-all cursor-help ${
                      badge.earned
                        ? "border-green-500/30 bg-green-500/5 hover:border-green-500/50"
                        : "border-gray-800 opacity-30 grayscale"
                    }`}
                  >
                    <span className="text-2xl">{badge.icon}</span>
                    <span className="text-[9px] text-center text-gray-400 mt-1 leading-tight">
                      {badge.name}
                    </span>
                    {badge.earned && (
                      <CheckCircle className="w-3 h-3 text-green-400 mt-1" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Eco Tip */}
            <div className="bg-gradient-to-br from-green-900/30 to-teal-900/20 border border-green-800/30 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <Leaf className="w-4 h-4 text-green-400" />
                <span className="text-xs font-bold text-green-400 uppercase tracking-wider">Eco Tip of the Day</span>
              </div>
              <p className="text-sm text-gray-300 leading-relaxed">
                Rinsing recyclables before binning them increases recycling efficiency by up to 40% and prevents contamination of whole batches.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
