"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { ConvexReactClient } from "convex/react";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { api } from "../../../convex/_generated/api";

let sharedClient: ConvexReactClient | null = null;
let sharedUrl: string | undefined = undefined;

function getConvexClient(url: string): ConvexReactClient {
  if (!sharedClient || sharedUrl !== url) {
    sharedClient = new ConvexReactClient(url);
    sharedUrl = url;
  }
  return sharedClient;
}

interface ConvexStatusValue {
  isConfigured: boolean;
  isReady: boolean;
}

const ConvexStatusContext = createContext<ConvexStatusValue>({
  isConfigured: false,
  isReady: false,
});

export function useConvexStatus() {
  return useContext(ConvexStatusContext);
}

export function useConvexConfigured() {
  return useContext(ConvexStatusContext).isConfigured;
}

export function ConvexClientProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
  const isConfigured = Boolean(convexUrl);
  const [client, setClient] = useState<ConvexReactClient | null>(null);

  useEffect(() => {
    if (!convexUrl) return;
    setClient(getConvexClient(convexUrl));
  }, [convexUrl]);

  if (!isConfigured || !client) {
    return (
      <ConvexStatusContext.Provider value={{ isConfigured, isReady: false }}>
        {children}
      </ConvexStatusContext.Provider>
    );
  }

  return (
    <ConvexStatusContext.Provider value={{ isConfigured: true, isReady: true }}>
      <ConvexAuthProvider
        client={client}
        api={{
          refreshSession: api.auth.refreshSession,
          signOut: api.auth.signOut,
          isAuthenticated: api.auth.isAuthenticated,
        }}
      >
        {children}
      </ConvexAuthProvider>
    </ConvexStatusContext.Provider>
  );
}
