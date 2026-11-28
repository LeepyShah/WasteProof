"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import {
  MapPin,
  ThumbsUp,
  MessageCircle,
  AlertTriangle,
  CheckCircle,
  Clock,
  Camera,
  Send,
  Flame,
  TrendingUp,
} from "lucide-react";

type IssueStatus = "reported" | "in-progress" | "resolved";

const statusConfig: Record<IssueStatus, { label: string; color: string; icon: React.ElementType }> = {
  reported: { label: "Reported", color: "bg-red-500/10 text-red-400 border-red-500/20", icon: AlertTriangle },
  "in-progress": { label: "In Progress", color: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20", icon: Clock },
  resolved: { label: "Resolved", color: "bg-green-500/10 text-green-400 border-green-500/20", icon: CheckCircle },
};

const categories = ["Illegal Dumping", "Bin Overflow", "Hazardous Waste", "E-Waste", "Environmental", "Other"];

const initialIssues = [
  {
    id: 1,
    title: "Illegal dumping near City Park",
    description: "Large pile of construction waste dumped near the east entrance of City Park. Includes broken concrete, tiles and wooden planks.",
    location: "City Park East Gate, Sector 12",
    reporter: "Ravi Kumar",
    avatar: "RK",
    time: "2 hours ago",
    upvotes: 24,
    comments: 8,
    status: "in-progress" as IssueStatus,
    category: "Illegal Dumping",
  },
  {
    id: 2,
    title: "Overflowing bins on Market Street",
    description: "Public waste bins on Market Street haven't been collected in 5 days. Bins are overflowing causing hygiene issues and attracting pests.",
    location: "Market Street, Block C",
    reporter: "Priya Sharma",
    avatar: "PS",
    time: "5 hours ago",
    upvotes: 41,
    comments: 15,
    status: "reported" as IssueStatus,
    category: "Bin Overflow",
  },
  {
    id: 3,
    title: "Hazardous chemical barrels abandoned",
    description: "Several unmarked barrels found near the old factory site. Possibly containing hazardous chemicals — needs urgent authority attention.",
    location: "Old Factory Road, Industrial Zone",
    reporter: "Amit Patel",
    avatar: "AP",
    time: "1 day ago",
    upvotes: 67,
    comments: 23,
    status: "in-progress" as IssueStatus,
    category: "Hazardous Waste",
  },
  {
    id: 4,
    title: "River bank cleanup success",
    description: "Plastic waste accumulated along the river bank after flooding. Community cleanup event organized — resolved with 50 volunteers!",
    location: "River Front, South Bank",
    reporter: "Meera Singh",
    avatar: "MS",
    time: "2 days ago",
    upvotes: 89,
    comments: 31,
    status: "resolved" as IssueStatus,
    category: "Environmental",
  },
  {
    id: 5,
    title: "E-waste dumped in residential alley",
    description: "Old computers, monitors, and electronic appliances dumped behind Apartment Block G. High leaching risk to soil and water.",
    location: "Residential Block G, Sector 5",
    reporter: "Suresh Nair",
    avatar: "SN",
    time: "3 days ago",
    upvotes: 33,
    comments: 12,
    status: "reported" as IssueStatus,
    category: "E-Waste",
  },
  {
    id: 6,
    title: "Bin fire hazard at construction site",
    description: "Waste bins near the ongoing construction on NH-48 are overflowing with flammable materials and have not been attended in a week.",
    location: "NH-48, Construction Zone B",
    reporter: "Deepika Roy",
    avatar: "DR",
    time: "4 days ago",
    upvotes: 19,
    comments: 6,
    status: "reported" as IssueStatus,
    category: "Illegal Dumping",
  },
];

export default function CommunityPage() {
  const [issues, setIssues] = useState(initialIssues);
  const [upvoted, setUpvoted] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState<"all" | IssueStatus>("all");
  const [form, setForm] = useState({
    title: "",
    description: "",
    location: "",
    category: "Illegal Dumping",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const toggleUpvote = (id: number) => {
    setUpvoted((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredIssues =
    filter === "all" ? issues : issues.filter((i) => i.status === filter);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 1200));
    setSubmitting(false);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setForm({ title: "", description: "", location: "", category: "Illegal Dumping" });
    }, 2500);
  };

  const totalResolved = issues.filter((i) => i.status === "resolved").length;
  const totalInProgress = issues.filter((i) => i.status === "in-progress").length;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 pt-24 pb-16">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Community Reports</h1>
          <p className="text-gray-400">
            Report, track, and resolve waste issues in your neighborhood together.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Reports", value: "1,234", icon: Flame, color: "text-white" },
            { label: "In Progress", value: totalInProgress.toString(), icon: Clock, color: "text-yellow-400" },
            { label: "Resolved", value: "876", icon: CheckCircle, color: "text-green-400" },
            { label: "Contributors", value: "2,890", icon: TrendingUp, color: "text-blue-400" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-gray-900 border border-gray-800 rounded-2xl p-4 text-center"
            >
              <stat.icon className={`w-5 h-5 ${stat.color} mx-auto mb-2`} />
              <div className={`text-2xl font-black ${stat.color}`}>{stat.value}</div>
              <div className="text-xs text-gray-500 mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Issues Feed ── */}
          <div className="lg:col-span-2">
            {/* Filter tabs */}
            <div className="flex flex-wrap gap-2 mb-5">
              {(["all", "reported", "in-progress", "resolved"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-all ${
                    filter === f
                      ? "bg-green-500 text-black"
                      : "bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white"
                  }`}
                >
                  {f === "in-progress" ? "In Progress" : f.charAt(0).toUpperCase() + f.slice(1)}
                  {f !== "all" && (
                    <span className="ml-1.5 text-xs opacity-70">
                      ({issues.filter((i) => i.status === f).length})
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Issue cards */}
            <div className="space-y-4">
              {filteredIssues.length === 0 && (
                <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-10 text-center">
                  <p className="text-gray-500">No issues in this category yet.</p>
                </div>
              )}

              {filteredIssues.map((issue) => {
                const sc = statusConfig[issue.status];
                const StatusIcon = sc.icon;
                return (
                  <div
                    key={issue.id}
                    className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-2xl p-5 transition-all"
                  >
                    {/* Top row */}
                    <div className="flex flex-wrap items-start gap-2 mb-2">
                      <span className="text-xs bg-gray-800 text-gray-400 px-2.5 py-0.5 rounded-full">
                        {issue.category}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${sc.color}`}
                      >
                        <StatusIcon className="w-3 h-3" />
                        {sc.label}
                      </span>
                    </div>

                    <h3 className="font-bold text-base mb-1">{issue.title}</h3>
                    <p className="text-gray-400 text-sm mb-3 leading-relaxed">
                      {issue.description}
                    </p>

                    {/* Meta */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 mb-3">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {issue.location}
                      </span>
                      <span>{issue.time}</span>
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <div className="bg-gray-800 rounded-full w-7 h-7 flex items-center justify-center text-[11px] font-bold">
                          {issue.avatar}
                        </div>
                        {issue.reporter}
                      </div>
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => toggleUpvote(issue.id)}
                          className={`flex items-center gap-1.5 text-sm transition-colors ${
                            upvoted.has(issue.id)
                              ? "text-green-400"
                              : "text-gray-500 hover:text-green-400"
                          }`}
                        >
                          <ThumbsUp className="w-4 h-4" />
                          <span className="font-medium">
                            {issue.upvotes + (upvoted.has(issue.id) ? 1 : 0)}
                          </span>
                        </button>
                        <button className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-white transition-colors">
                          <MessageCircle className="w-4 h-4" />
                          <span className="font-medium">{issue.comments}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Report Form ── */}
          <div>
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 sticky top-24">
              <h2 className="font-bold text-lg mb-5 flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-400" />
                Report an Issue
              </h2>

              {submitted ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <CheckCircle className="w-14 h-14 text-green-400 mb-3" />
                  <p className="font-bold text-green-400 text-lg">Report Submitted!</p>
                  <p className="text-gray-400 text-sm mt-1">
                    Thank you for helping keep your community clean.
                  </p>
                  <div className="mt-3 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-2">
                    <span className="text-green-400 font-bold">+20 EcoPoints</span>
                    <span className="text-gray-400 text-sm"> earned!</span>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="text-xs text-gray-400 font-medium block mb-1.5 uppercase tracking-wider">
                      Issue Title *
                    </label>
                    <input
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="Brief description of the problem"
                      required
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-gray-600 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500/20 transition"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 font-medium block mb-1.5 uppercase tracking-wider">
                      Category *
                    </label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2.5 text-white text-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500/20 transition"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 font-medium block mb-1.5 uppercase tracking-wider">
                      Location *
                    </label>
                    <input
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                      placeholder="Street address or landmark"
                      required
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-gray-600 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500/20 transition"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 font-medium block mb-1.5 uppercase tracking-wider">
                      Description *
                    </label>
                    <textarea
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Describe the issue in detail — include severity, estimated waste volume, etc."
                      required
                      rows={4}
                      className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-gray-600 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500/20 transition resize-none"
                    />
                  </div>

                  <button
                    type="button"
                    className="w-full border border-dashed border-gray-700 hover:border-orange-500/50 hover:bg-orange-500/5 rounded-xl py-2.5 text-sm text-gray-500 hover:text-orange-400 transition-all flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Attach Photo (optional)
                  </button>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-orange-500 hover:bg-orange-400 disabled:bg-orange-800 text-black font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all hover:scale-[1.02]"
                  >
                    {submitting ? (
                      "Submitting..."
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Submit Report
                      </>
                    )}
                  </button>

                  <p className="text-center text-xs text-gray-600">
                    Earn <span className="text-green-400">+20 EcoPoints</span> for every valid report
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
