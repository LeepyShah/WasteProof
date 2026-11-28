"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import {
  Calendar,
  Clock,
  MapPin,
  Recycle,
  Package,
  AlertTriangle,
  Trash2,
  CheckCircle,
  XCircle,
  Plus,
  Flame,
} from "lucide-react";

const wasteTypeOptions = [
  { value: "recyclable", label: "Recyclable Waste", icon: Recycle, color: "text-blue-400", bg: "bg-blue-500/10" },
  { value: "organic", label: "Organic / Food Waste", icon: Package, color: "text-green-400", bg: "bg-green-500/10" },
  { value: "hazardous", label: "Hazardous Waste", icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/10" },
  { value: "general", label: "General Waste", icon: Trash2, color: "text-gray-400", bg: "bg-gray-500/10" },
  { value: "ewaste", label: "E-Waste / Electronics", icon: Flame, color: "text-orange-400", bg: "bg-orange-500/10" },
];

const timeSlots = ["08:00 AM", "09:00 AM", "10:00 AM", "11:00 AM", "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"];

const scheduledPickups = [
  {
    id: 1,
    type: "recyclable",
    date: "2024-12-02",
    displayDate: "Mon, Dec 2, 2024",
    time: "10:00 AM",
    address: "123 Green Street, Eco City",
    status: "scheduled",
    items: ["Plastic bottles", "Paper", "Cardboard"],
    points: 15,
  },
  {
    id: 2,
    type: "organic",
    date: "2024-12-05",
    displayDate: "Thu, Dec 5, 2024",
    time: "09:00 AM",
    address: "123 Green Street, Eco City",
    status: "scheduled",
    items: ["Food scraps", "Garden waste", "Compostable packaging"],
    points: 10,
  },
  {
    id: 3,
    type: "general",
    date: "2024-11-25",
    displayDate: "Mon, Nov 25, 2024",
    time: "11:00 AM",
    address: "123 Green Street, Eco City",
    status: "collected",
    items: ["Mixed household waste"],
    points: 5,
  },
  {
    id: 4,
    type: "hazardous",
    date: "2024-11-18",
    displayDate: "Mon, Nov 18, 2024",
    time: "02:00 PM",
    address: "123 Green Street, Eco City",
    status: "collected",
    items: ["Old batteries", "Paint cans", "Cleaning chemicals"],
    points: 25,
  },
];

export default function SchedulePage() {
  const [showForm, setShowForm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [pickups, setPickups] = useState(scheduledPickups);
  const [form, setForm] = useState({
    type: "recyclable",
    date: "",
    time: "09:00 AM",
    address: "",
    notes: "",
  });

  const upcoming = pickups.filter((p) => p.status === "scheduled");
  const history = pickups.filter((p) => p.status === "collected");

  const today = new Date().toISOString().split("T")[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setShowForm(false);
      setForm({ type: "recyclable", date: "", time: "09:00 AM", address: "", notes: "" });
    }, 2500);
  };

  const cancelPickup = (id: number) => {
    setPickups((prev) => prev.filter((p) => p.id !== id));
  };

  const getTypeInfo = (type: string) =>
    wasteTypeOptions.find((t) => t.value === type) ?? wasteTypeOptions[3];

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 pt-24 pb-16">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">Schedule Pickup</h1>
            <p className="text-gray-400">
              Book a waste collection at your convenience and earn EcoPoints.
            </p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="bg-green-500 hover:bg-green-400 text-black font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all hover:scale-105 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            New Pickup
          </button>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: "Upcoming", value: upcoming.length, color: "text-blue-400" },
            { label: "Total Scheduled", value: pickups.length, color: "text-white" },
            { label: "Successfully Collected", value: history.length, color: "text-green-400" },
          ].map((s) => (
            <div key={s.label} className="bg-gray-900 border border-gray-800 rounded-2xl p-4 text-center">
              <div className={`text-3xl font-black ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── Schedule Form ── */}
        {showForm && (
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 mb-8">
            <h2 className="font-bold text-xl mb-6 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-green-400" />
              Schedule New Pickup
            </h2>

            {submitted ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                <CheckCircle className="w-14 h-14 text-green-400" />
                <p className="text-xl font-bold text-green-400">Pickup Scheduled!</p>
                <p className="text-gray-400">
                  You&apos;ll receive a reminder 24 hours before collection.
                  <br />
                  <span className="text-green-400 font-semibold">+10 EcoPoints</span> added to your account.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Waste Type */}
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-medium">
                    Waste Type *
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500/30 transition"
                  >
                    {wasteTypeOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date */}
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-medium">
                    Preferred Date *
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    min={today}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500/30 transition"
                  />
                </div>

                {/* Time */}
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-medium">
                    Preferred Time *
                  </label>
                  <select
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500/30 transition"
                  >
                    {timeSlots.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Address */}
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-medium">
                    Pickup Address *
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="e.g. 123 Main Street, City"
                    required
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500/30 transition"
                  />
                </div>

                {/* Notes */}
                <div className="md:col-span-2">
                  <label className="text-sm text-gray-400 mb-2 block font-medium">
                    Additional Notes
                  </label>
                  <textarea
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="e.g. Gate code is 1234, leave at the front door..."
                    rows={3}
                    className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500/30 transition resize-none"
                  />
                </div>

                {/* Actions */}
                <div className="md:col-span-2 flex gap-3">
                  <button
                    type="submit"
                    className="bg-green-500 hover:bg-green-400 text-black font-bold px-7 py-3 rounded-xl transition-all hover:scale-105"
                  >
                    Confirm Pickup
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="border border-gray-700 hover:border-gray-500 text-gray-400 hover:text-white px-7 py-3 rounded-xl transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ── Upcoming Pickups ── */}
        <section className="mb-10">
          <h2 className="font-bold text-xl mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-400" />
            Upcoming Pickups
            {upcoming.length > 0 && (
              <span className="bg-blue-500/20 text-blue-400 text-xs px-2 py-0.5 rounded-full border border-blue-500/20">
                {upcoming.length}
              </span>
            )}
          </h2>

          {upcoming.length === 0 ? (
            <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-10 text-center">
              <Calendar className="w-12 h-12 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No upcoming pickups</p>
              <p className="text-gray-600 text-sm mt-1">
                Click &ldquo;New Pickup&rdquo; to schedule your first collection.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {upcoming.map((pickup) => {
                const typeInfo = getTypeInfo(pickup.type);
                return (
                  <div
                    key={pickup.id}
                    className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-2xl p-5 transition-all"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className={`${typeInfo.bg} rounded-xl p-3 self-start`}>
                        <typeInfo.icon className={`w-6 h-6 ${typeInfo.color}`} />
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-lg">{typeInfo.label}</div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-400 mt-1">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            {pickup.displayDate}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            {pickup.time}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5" />
                            {pickup.address}
                          </span>
                        </div>
                        <div className="text-xs text-gray-600 mt-1.5">
                          Items: {pickup.items.join(" · ")}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 self-start sm:self-auto">
                        <span className="bg-blue-500/10 text-blue-400 text-xs px-3 py-1.5 rounded-full border border-blue-500/20 font-medium">
                          Scheduled
                        </span>
                        <button
                          onClick={() => cancelPickup(pickup.id)}
                          title="Cancel pickup"
                          className="text-gray-600 hover:text-red-400 transition-colors"
                        >
                          <XCircle className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ── History ── */}
        <section>
          <h2 className="font-bold text-xl mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-400" />
            Pickup History
          </h2>
          <div className="space-y-3">
            {history.map((pickup) => {
              const typeInfo = getTypeInfo(pickup.type);
              return (
                <div
                  key={pickup.id}
                  className="bg-gray-900/40 border border-gray-800/50 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4 opacity-70 hover:opacity-90 transition-opacity"
                >
                  <div className="bg-green-500/10 rounded-xl p-2.5">
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  </div>
                  <div className="flex-1">
                    <div className="font-medium text-gray-300">{typeInfo.label}</div>
                    <div className="flex flex-wrap gap-x-4 text-xs text-gray-500 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {pickup.displayDate}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {pickup.address}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-start sm:self-auto">
                    <span className="text-green-400 text-xs font-semibold">
                      +{pickup.points} pts
                    </span>
                    <span className="bg-green-500/10 text-green-400 text-xs px-3 py-1.5 rounded-full border border-green-500/20">
                      Collected ✓
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
