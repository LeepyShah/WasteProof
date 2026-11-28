import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";

export const metadata: Metadata = {
  title: "WasteProof — Every kilo logged. Every pickup proven.",
  description:
    "Hostels, hotels and communities record their separated waste. Recyclers, composters and NGOs claim it. Both sides see who took what, when, and how much it really weighed.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
