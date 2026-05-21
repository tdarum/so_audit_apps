import type { Metadata } from "next";
import "./globals.css";
import type { UserRole } from "@/types/stock-opname";

export const metadata: Metadata = {
  title: "InTools — Stock Opname",
  description: "Pandai Gadai internal stock opname system",
};

// Simulate authenticated viewer role — replace with real session/auth
// AC-IA-RBAC-001: FL cannot see IA features
// AC-IA-RBAC-002: IA can see cross-branch data
const VIEWER_ROLE: UserRole = "ia_officer";

const IA_ROLES: UserRole[] = ["ia_officer", "ia_management", "ho"];
const MANAGER_ROLES: UserRole[] = ["am", "ho", "ia_management"];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const canSeeIa = IA_ROLES.includes(VIEWER_ROLE);
  const canSeeRisk = [...IA_ROLES, ...MANAGER_ROLES].includes(VIEWER_ROLE);

  return (
    <html lang="id">
      <body className="min-h-screen bg-gray-50 text-gray-900 antialiased">
        <nav className="border-b border-gray-200 bg-white px-6 py-3 flex items-center gap-1 flex-wrap">
          <a href="/" className="font-semibold text-gray-900 hover:text-blue-600 mr-3">InTools</a>

          {/* Operational — all roles */}
          <NavGroup label="Operasional">
            <NavLink href="/stock-opname" label="Stock Opname" />
          </NavGroup>

          {/* IA features — hidden from FL/Kanit (AC-IA-RBAC-001) */}
          {canSeeIa && (
            <NavGroup label="Audit IA">
              <NavLink href="/ia-audit" label="Daftar Audit" />
              <NavLink href="/ia-audit/create" label="Buat Audit" />
              <NavLink href="/audit-trail" label="Audit Trail" />
              <NavLink href="/collateral/SBG-12345" label="Timeline Jaminan" />
            </NavGroup>
          )}

          {/* Risk — IA + management */}
          {canSeeRisk && (
            <NavGroup label="Risiko">
              <NavLink href="/risk" label="Dashboard Risiko" />
            </NavGroup>
          )}
        </nav>
        <main className="px-6 py-6">{children}</main>
      </body>
    </html>
  );
}

function NavGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-0.5">
      <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2">{label}</span>
      <div className="flex items-center gap-0.5">{children}</div>
      <span className="text-gray-200 mx-2">|</span>
    </div>
  );
}

function NavLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="rounded px-2.5 py-1.5 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
    >
      {label}
    </a>
  );
}
