import AppShell from "@/components/AppShell";

export default function TakerLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="taker">{children}</AppShell>;
}
