import { useState } from "react";
import { Outlet } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AppHeader } from "@/layouts/app-layout/AppHeader";
import {
  AppSidebar,
  SidebarNavContent,
} from "@/layouts/app-layout/AppSidebar";

export function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <AppSidebar />

      <Dialog open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <DialogContent className="top-0 left-0 h-full max-w-[260px] translate-x-0 translate-y-0 rounded-none border-r p-0">
          <DialogHeader className="border-b border-border px-4 py-3.5">
            <DialogTitle className="flex items-center gap-2 text-base">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
                DH
              </span>
              Dev Hub
            </DialogTitle>
            <DialogDescription className="sr-only">
              Mobile workspace navigation
            </DialogDescription>
          </DialogHeader>
          <SidebarNavContent onNavigate={() => setMobileMenuOpen(false)} />
        </DialogContent>
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
