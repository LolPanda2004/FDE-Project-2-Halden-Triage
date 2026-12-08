import type { Metadata } from "next";
import { Suspense } from "react";
import ModelView from "@/components/views/ModelView";

export const metadata: Metadata = { title: "Classic model" };

export default function Page() {
  return (
    <Suspense fallback={<h1 className="text-3xl font-bold mb-4">Classic model</h1>}>
      <ModelView />
    </Suspense>
  );
}
