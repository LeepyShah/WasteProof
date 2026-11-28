import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "WasteProof — AI-Powered Waste Management",
  description:
    "Smart waste classification, pickup scheduling, community reporting, and gamified sustainability — all in one platform powered by Google Gemini AI.",
  keywords: [
    "waste management",
    "recycling",
    "AI",
    "sustainability",
    "eco-friendly",
    "green technology",
  ],
  authors: [{ name: "WasteProof Team" }],
  openGraph: {
    title: "WasteProof — AI-Powered Waste Management",
    description:
      "Make waste disappear the smart way with AI classification and community action.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${inter.className} bg-gray-950 text-white antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
