import AppShell from "@/components/AppShell";

export default function GiverLayout({ children }: { children: React.ReactNode }) {
  return <AppShell role="giver">{children}</AppShell>;
}
