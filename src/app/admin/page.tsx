import type { Metadata } from "next";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: "Admin CMS — Portfolio",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <AdminAuthGate>
      <AdminShell />
    </AdminAuthGate>
  );
}
