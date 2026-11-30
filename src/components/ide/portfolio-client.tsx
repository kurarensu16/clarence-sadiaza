"use client";

import React from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useConvexStatus } from "@/components/providers/convex-provider";
import {
  FALLBACK_PORTFOLIO,
  type PublicPortfolioData,
} from "@/lib/portfolio-types";
import { IdeWorkspace } from "./ide-workspace";

export function PortfolioClient() {
  const { isConfigured, isReady } = useConvexStatus();

  if (!isConfigured) {
    return <IdeWorkspace data={FALLBACK_PORTFOLIO} isDemoFallback />;
  }

  if (!isReady) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[var(--ide-chrome)] font-mono text-[12px] text-[var(--ide-fg-muted)]">
        Loading workspace...
      </div>
    );
  }

  return <LivePortfolioClient />;
}

function LivePortfolioClient() {
  const live = useQuery(api.portfolio.getPublicPortfolio);

  if (live === undefined) {
    return (
      <div className="flex h-dvh items-center justify-center bg-[var(--ide-chrome)] font-mono text-[12px] text-[var(--ide-fg-muted)]">
        Loading workspace...
      </div>
    );
  }

  const hasAnyLiveData =
    live.about !== null ||
    live.experiences.length > 0 ||
    live.stackItems.length > 0 ||
    live.projects.length > 0 ||
    live.certifications.length > 0 ||
    live.contact !== null;

  const data: PublicPortfolioData = hasAnyLiveData ? live : FALLBACK_PORTFOLIO;

  return <IdeWorkspace data={data} isDemoFallback={!hasAnyLiveData} />;
}
