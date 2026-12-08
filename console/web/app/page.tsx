import type { Metadata } from "next";
import OverviewView from "@/components/views/OverviewView";

export const metadata: Metadata = { title: { absolute: "Overview · Halden Router Console" } };

export default function Page() {
  return <OverviewView />;
}
