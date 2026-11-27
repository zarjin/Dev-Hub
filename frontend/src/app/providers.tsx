import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { Toaster } from "sonner";
import { store } from "@/app/store";
import { ThemeProvider } from "@/app/ThemeProvider";
import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";
import { AuthInitializer } from "@/features/auth/AuthInitializer";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <ThemeProvider>
          <AuthInitializer>
            {children}
            <Toaster richColors position="top-right" closeButton />
          </AuthInitializer>
        </ThemeProvider>
      </Provider>
    </ErrorBoundary>
  );
}
