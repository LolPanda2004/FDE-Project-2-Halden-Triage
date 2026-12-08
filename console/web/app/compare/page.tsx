import type { Metadata } from "next";
import { Suspense } from "react";
import CompareView from "@/components/views/CompareView";

export const metadata: Metadata = { title: "Router comparison" };

export default function Page() {
  return (
    <Suspense fallback={<h1 className="text-3xl font-bold mb-4">Router comparison</h1>}>
      <CompareView />
    </Suspense>
  );
}
