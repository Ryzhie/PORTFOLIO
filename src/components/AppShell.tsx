"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ClickSpark } from "@/components/bits/ClickSpark";
import { FloatingAmbientBar } from "@/components/bits/FloatingAmbientBar";
import { TargetCursor } from "@/components/bits/EffectPrimitives";
import { LineSidebar } from "@/components/LineSidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const isGate = usePathname() === "/gate";

  return (
    <>
      {!isGate && <TargetCursor />}
      {!isGate && <ClickSpark />}
      {!isGate && <SiteHeader />}
      {!isGate && <LineSidebar />}
      <main id="main-content" className="flex-1">
        {children}
      </main>
      {!isGate && <SiteFooter />}
      {!isGate && <FloatingAmbientBar />}
    </>
  );
}
