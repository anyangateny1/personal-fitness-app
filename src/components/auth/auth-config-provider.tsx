"use client";

import * as React from "react";
import type { BrowserAuthClientConfig } from "@/lib/auth/types";

const DEFAULT_AUTH_CONFIG: BrowserAuthClientConfig = {
  backendUrl: "http://localhost:3001",
  publishableKey: "hpk_v1.local",
};

const AuthConfigContext = React.createContext<BrowserAuthClientConfig>(DEFAULT_AUTH_CONFIG);

interface AuthConfigProviderProps {
  config: BrowserAuthClientConfig;
  children: React.ReactNode;
}

export function AuthConfigProvider({ config, children }: AuthConfigProviderProps) {
  return <AuthConfigContext.Provider value={config}>{children}</AuthConfigContext.Provider>;
}

export function useAuthConfig(): BrowserAuthClientConfig {
  return React.useContext(AuthConfigContext);
}
