import type { Metadata } from "next";
import { Suspense } from "react";
import { ModuleSkeleton } from "@/components/ui";
import { CustomersContent } from "./CustomersContent";

export const metadata: Metadata = {
  title: "Customers",
  description: "Converted Tax Beam customers and service progression.",
};

export default function CustomersPage() {
  return (
    <Suspense fallback={<ModuleSkeleton />}>
      <CustomersContent />
    </Suspense>
  );
}
