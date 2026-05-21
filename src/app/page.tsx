import Link from "next/link";

export default function Home() {
  return (
    <div className="max-w-xl mx-auto py-12 space-y-4">
      <h1 className="text-2xl font-semibold">InTools — Stock Opname</h1>
      <p className="text-gray-500 text-sm">Navigasi fitur:</p>
      <div className="space-y-2">
        <NavCard href="/stock-opname" label="List Stock Opname" desc="Hari Ini & Semua Riwayat" />
        <NavCard href="/stock-opname/scan/create" label="Buat Scan SO" desc="Scan SBG individual" />
      </div>
    </div>
  );
}

function NavCard({ href, label, desc }: { href: string; label: string; desc: string }) {
  return (
    <Link
      href={href}
      className="block rounded-lg border border-gray-200 bg-white px-5 py-4 hover:border-blue-300 hover:shadow-sm transition"
    >
      <p className="font-medium text-gray-900">{label}</p>
      <p className="text-sm text-gray-500">{desc}</p>
    </Link>
  );
}
