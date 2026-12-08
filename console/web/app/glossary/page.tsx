import type { Metadata } from "next";
import { Suspense } from "react";
import GlossaryView from "@/components/views/GlossaryView";

export const metadata: Metadata = { title: "Glossary" };

export default function Page() {
  return (
    <Suspense fallback={<h1 className="text-3xl font-bold mb-4">Glossary</h1>}>
      <GlossaryView />
    </Suspense>
  );
}
