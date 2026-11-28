import Link from "next/link";
import { Leaf, Github, Twitter, Linkedin, Mail } from "lucide-react";

const footerLinks = {
  Platform: [
    { href: "/classify", label: "AI Classifier" },
    { href: "/schedule", label: "Schedule Pickup" },
    { href: "/community", label: "Community" },
    { href: "/leaderboard", label: "Leaderboard" },
    { href: "/dashboard", label: "Dashboard" },
  ],
  Company: [
    { href: "#", label: "About Us" },
    { href: "#", label: "Blog" },
    { href: "#", label: "Careers" },
    { href: "#", label: "Press Kit" },
  ],
  Legal: [
    { href: "#", label: "Privacy Policy" },
    { href: "#", label: "Terms of Service" },
    { href: "#", label: "Cookie Policy" },
  ],
};

export default function Footer() {
  return (
    <footer className="border-t border-gray-800/60 bg-gray-950">
      <div className="max-w-7xl mx-auto px-4 py-14">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 mb-10">
          {/* Brand */}
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-2 font-bold text-xl mb-4">
              <div className="bg-green-500 rounded-lg p-1.5">
                <Leaf className="w-4 h-4 text-black" />
              </div>
              WasteProof
            </Link>
            <p className="text-gray-500 text-sm leading-relaxed mb-5 max-w-xs">
              AI-powered waste management for a cleaner, greener world. Classify,
              schedule, report, and earn — all in one place.
            </p>
            {/* Newsletter */}
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Your email"
                className="bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:border-green-500 focus:outline-none flex-1 max-w-[180px]"
              />
              <button className="bg-green-500 hover:bg-green-400 text-black text-sm font-semibold px-3 py-2 rounded-lg transition-colors flex items-center gap-1">
                <Mail className="w-3.5 h-3.5" />
                Subscribe
              </button>
            </div>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-semibold text-sm text-gray-300 mb-4">{category}</h4>
              <div className="space-y-3">
                {links.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    className="block text-sm text-gray-500 hover:text-green-400 transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-gray-600 text-sm">
            © 2024 WasteProof. Built with ❤️ for a better planet 🌍
          </p>
          <div className="flex items-center gap-4">
            <a href="#" aria-label="GitHub" className="text-gray-600 hover:text-gray-300 transition-colors">
              <Github className="w-4 h-4" />
            </a>
            <a href="#" aria-label="Twitter" className="text-gray-600 hover:text-gray-300 transition-colors">
              <Twitter className="w-4 h-4" />
            </a>
            <a href="#" aria-label="LinkedIn" className="text-gray-600 hover:text-gray-300 transition-colors">
              <Linkedin className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
