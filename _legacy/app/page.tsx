import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Camera,
  Calendar,
  Users,
  Award,
  ArrowRight,
  Leaf,
  Recycle,
  MapPin,
  BarChart3,
  Shield,
  Zap,
  ChevronRight,
  Star,
  CheckCircle,
} from "lucide-react";

const stats = [
  { label: "Tons Classified", value: "12,500+" },
  { label: "Active Users", value: "25,000+" },
  { label: "Cities Covered", value: "150+" },
  { label: "EcoPoints Earned", value: "5M+" },
];

const features = [
  {
    icon: Camera,
    title: "AI Waste Classification",
    description:
      "Upload a photo and our Gemini AI instantly identifies the waste type and provides proper disposal instructions.",
    color: "text-green-400",
    bg: "bg-green-400/10",
    border: "border-green-400/20",
  },
  {
    icon: Calendar,
    title: "Smart Pickup Scheduling",
    description:
      "Schedule waste pickups at your convenience. Get automated reminders and track your pickup history.",
    color: "text-blue-400",
    bg: "bg-blue-400/10",
    border: "border-blue-400/20",
  },
  {
    icon: MapPin,
    title: "Recycling Center Finder",
    description:
      "Discover nearby recycling centers, drop-off points, and special waste disposal facilities.",
    color: "text-purple-400",
    bg: "bg-purple-400/10",
    border: "border-purple-400/20",
  },
  {
    icon: Users,
    title: "Community Reporting",
    description:
      "Report illegal dumping sites, track cleanup progress, and collaborate with neighbors to keep your city clean.",
    color: "text-orange-400",
    bg: "bg-orange-400/10",
    border: "border-orange-400/20",
  },
  {
    icon: Award,
    title: "EcoPoints & Rewards",
    description:
      "Earn points for every eco-friendly action. Redeem for rewards and climb the community leaderboard.",
    color: "text-yellow-400",
    bg: "bg-yellow-400/10",
    border: "border-yellow-400/20",
  },
  {
    icon: BarChart3,
    title: "Impact Analytics",
    description:
      "Track your environmental footprint with detailed reports, CO₂ savings calculations, and weekly insights.",
    color: "text-teal-400",
    bg: "bg-teal-400/10",
    border: "border-teal-400/20",
  },
];

const steps = [
  {
    step: "01",
    title: "Snap a Photo",
    description:
      "Take a photo of any waste item with your phone camera or upload from your gallery.",
    icon: Camera,
  },
  {
    step: "02",
    title: "AI Analysis",
    description:
      "Our Gemini-powered AI classifies the waste and provides personalized disposal recommendations instantly.",
    icon: Zap,
  },
  {
    step: "03",
    title: "Act & Earn",
    description:
      "Follow the instructions, schedule a pickup if needed, and earn EcoPoints for every sustainable action.",
    icon: Award,
  },
];

const testimonials = [
  {
    name: "Priya Sharma",
    role: "Eco Champion · Level 15",
    avatar: "PS",
    quote:
      "WasteProof completely changed how I think about waste. The AI classifier is incredibly accurate and the EcoPoints system keeps me motivated every day!",
    stars: 5,
  },
  {
    name: "Rahul Verma",
    role: "Community Leader · Level 14",
    avatar: "RV",
    quote:
      "I reported 12 illegal dumping sites through the community feature. Within a week, 10 were cleaned up. The impact is real and measurable.",
    stars: 5,
  },
  {
    name: "Anita Krishnan",
    role: "Recycler Pro · Level 13",
    avatar: "AK",
    quote:
      "Scheduling waste pickups used to be a headache. Now it takes 30 seconds and I get a reminder the day before. Absolutely love this platform.",
    stars: 5,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Navbar />

      {/* ── Hero Section ── */}
      <section className="relative overflow-hidden pt-32 pb-24 px-4">
        {/* Background glows */}
        <div className="absolute inset-0 bg-gradient-to-br from-green-950/40 via-gray-950 to-teal-950/20 pointer-events-none" />
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-green-500/8 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-40 left-1/4 w-[400px] h-[300px] bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-5xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-full px-4 py-2 text-sm text-green-400 mb-8">
            <Leaf className="w-4 h-4" />
            <span>Powered by Google Gemini AI</span>
            <span className="bg-green-500/20 rounded-full px-2 py-0.5 text-xs font-semibold">New</span>
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-7xl font-black mb-6 leading-[1.1] tracking-tight">
            Make Waste{" "}
            <span className="bg-gradient-to-r from-green-400 via-emerald-400 to-teal-400 bg-clip-text text-transparent">
              Disappear
            </span>
            <br />
            The Smart Way
          </h1>

          <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            WasteProof uses AI to classify waste, schedule pickups, connect
            communities, and reward sustainable behavior — all in one powerful
            platform.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Link href="/classify">
              <button className="bg-green-500 hover:bg-green-400 text-black font-bold px-8 py-4 rounded-xl flex items-center justify-center gap-2 transition-all hover:scale-105 shadow-lg shadow-green-500/20">
                <Camera className="w-5 h-5" />
                Try AI Classifier Free
                <ArrowRight className="w-5 h-5" />
              </button>
            </Link>
            <Link href="/dashboard">
              <button className="border border-gray-700 hover:border-green-500/50 text-white px-8 py-4 rounded-xl flex items-center justify-center gap-2 transition-all hover:bg-green-500/5">
                View Dashboard
                <ChevronRight className="w-5 h-5" />
              </button>
            </Link>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl md:text-4xl font-black text-white">
                  {stat.value}
                </div>
                <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-gray-800/60 border border-gray-700/50 rounded-full px-4 py-2 text-sm text-gray-400 mb-4">
              <Star className="w-4 h-4 text-yellow-400" />
              Everything You Need
            </div>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              A Complete Ecosystem for{" "}
              <span className="text-green-400">Smart Waste</span>
            </h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              From AI-powered classification to community action — WasteProof
              covers every step of responsible waste management.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feature) => (
              <div
                key={feature.title}
                className={`bg-gray-900/80 border border-gray-800 rounded-2xl p-6 hover:border-gray-600 transition-all group hover:-translate-y-1`}
              >
                <div
                  className={`${feature.bg} border ${feature.border} w-12 h-12 rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform`}
                >
                  <feature.icon className={`w-5 h-5 ${feature.color}`} />
                </div>
                <h3 className="font-bold text-lg mb-2">{feature.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="py-24 px-4 bg-gray-900/40 border-y border-gray-800/40">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-gray-400 text-lg">
              Three simple steps to a cleaner world
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {steps.map((step, i) => (
              <div key={step.step} className="relative text-center">
                {/* Connector line */}
                {i < steps.length - 1 && (
                  <div className="hidden md:block absolute top-10 left-[60%] w-[80%] h-px bg-gradient-to-r from-green-500/40 to-transparent z-0" />
                )}
                <div className="relative z-10">
                  <div className="text-7xl font-black text-green-500/15 mb-2 select-none">
                    {step.step}
                  </div>
                  <div className="bg-green-500/10 border border-green-500/20 w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 -mt-6">
                    <step.icon className="w-6 h-6 text-green-400" />
                  </div>
                  <h3 className="font-bold text-xl mb-3">{step.title}</h3>
                  <p className="text-gray-400 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Loved by Eco-Warriors</h2>
            <p className="text-gray-400 text-lg">
              Join thousands making a real difference
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div
                key={t.name}
                className="bg-gray-900 border border-gray-800 rounded-2xl p-6 hover:border-gray-700 transition-all"
              >
                {/* Stars */}
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: t.stars }).map((_, i) => (
                    <Star
                      key={i}
                      className="w-4 h-4 text-yellow-400 fill-yellow-400"
                    />
                  ))}
                </div>
                <p className="text-gray-300 text-sm leading-relaxed mb-5 italic">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="bg-green-500/20 border border-green-500/30 rounded-full w-10 h-10 flex items-center justify-center text-xs font-bold text-green-400">
                    {t.avatar}
                  </div>
                  <div>
                    <div className="font-semibold text-sm">{t.name}</div>
                    <div className="text-xs text-gray-500">{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Section ── */}
      <section className="py-24 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="relative bg-gradient-to-br from-green-900/40 via-gray-900 to-teal-900/20 border border-green-800/30 rounded-3xl p-16 overflow-hidden">
            {/* Background glow */}
            <div className="absolute inset-0 bg-green-500/5 rounded-3xl" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[200px] bg-green-500/10 rounded-full blur-3xl" />

            <div className="relative">
              <Shield className="w-14 h-14 text-green-400 mx-auto mb-6" />
              <h2 className="text-4xl md:text-5xl font-bold mb-4">
                Ready to Make an Impact?
              </h2>
              <p className="text-gray-400 text-lg mb-3 max-w-xl mx-auto">
                Join 25,000+ eco-warriors already using WasteProof to build a
                sustainable future — one piece of waste at a time.
              </p>

              {/* Benefits list */}
              <div className="flex flex-wrap justify-center gap-4 mb-10 mt-6">
                {[
                  "Free to use",
                  "No sign-up required",
                  "AI-powered",
                  "Real impact",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-1.5 text-sm text-green-400"
                  >
                    <CheckCircle className="w-4 h-4" />
                    {item}
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/classify">
                  <button className="bg-green-500 hover:bg-green-400 text-black font-bold px-10 py-4 rounded-xl inline-flex items-center gap-2 transition-all hover:scale-105 shadow-xl shadow-green-500/20">
                    Start Classifying Waste
                    <Zap className="w-5 h-5" />
                  </button>
                </Link>
                <Link href="/community">
                  <button className="border border-gray-600 hover:border-gray-500 text-white px-10 py-4 rounded-xl inline-flex items-center gap-2 transition-all">
                    <Users className="w-5 h-5" />
                    Join Community
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
