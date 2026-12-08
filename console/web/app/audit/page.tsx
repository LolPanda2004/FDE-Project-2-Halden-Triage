import type { Metadata } from "next";
import { Suspense } from "react";
import AuditView from "@/components/views/AuditView";

export const metadata: Metadata = { title: "Data audit" };

export default function Page() {
  return (
    <Suspense fallback={<h1 className="text-3xl font-bold mb-4">Data audit</h1>}>
      <AuditView />
    </Suspense>
  );
}
