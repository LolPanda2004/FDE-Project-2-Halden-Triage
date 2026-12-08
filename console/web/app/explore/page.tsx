import type { Metadata } from "next";
import { Suspense } from "react";
import ExploreView from "@/components/views/ExploreView";

export const metadata: Metadata = { title: "Confusion explorer" };

export default function Page() {
  return (
    <Suspense fallback={<h1 className="text-3xl font-bold mb-4">Confusion explorer</h1>}>
      <ExploreView />
    </Suspense>
  );
}
