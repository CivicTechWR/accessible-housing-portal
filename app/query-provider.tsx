"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { config } from "zod/v4/core";

// Zod probes for JIT support by calling Function(), which the CSP in proxy.ts blocks. The setting is
// shared by every Zod import. It comes from the core entry point because importing `z` here would
// add Zod's schema classes to the JavaScript of every page.
config({ jitless: true });

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
            staleTime: 30_000,
          },
        },
      }),
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
