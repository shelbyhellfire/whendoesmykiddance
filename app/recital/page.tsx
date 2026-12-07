import type { Metadata } from "next";
import { Suspense } from "react";
import LoadingState from "../components/LoadingState";
import RecitalPageClient from "./RecitalPageClient";

export const metadata: Metadata = {
  title: "Recital Lineup",
  description: "Pick your dance teams and see their routines in recital order.",
  openGraph: {
    title: "Recital Lineup",
    description:
      "Pick your dance teams and see their routines in recital order.",
    type: "website",
  },
};

export default function RecitalPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading recital..." />}>
      <RecitalPageClient />
    </Suspense>
  );
}
