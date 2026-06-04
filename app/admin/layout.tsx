import Link from 'next/link';
import { signOut } from '@/lib/auth/actions';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex bg-neutral-100">
      <aside className="w-64 bg-white border-r p-4 text-sm flex flex-col">
        <Link href="/admin/dashboard" className="font-semibold mb-4 px-3 tracking-tight">Haadi Shipping</Link>
        <nav className="space-y-1 flex-1">
          <Link href="/admin/dashboard" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Home</Link>
          <Link href="/admin/customers" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Customers</Link>
          <Link href="/admin/shipments" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Shipments</Link>
          <Link href="/admin/yard" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Yard Queue</Link>
          <Link href="/admin/containers" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Containers</Link>
          <Link href="/admin/unidentified" className="block px-3 py-1.5 rounded hover:bg-neutral-100">Unidentified</Link>
          <div className="my-2 border-t" />
          <Link href="/admin/settings" className="block px-3 py-1.5 rounded hover:bg-neutral-100 text-neutral-500">Settings (Admin)</Link>
        </nav>

        <div className="pt-4 mt-auto border-t">
          <form action={signOut}>
            <button type="submit" className="w-full text-left px-3 py-1.5 rounded text-red-600 hover:bg-neutral-50">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <div className="flex-1">{children}</div>
    </div>
  );
}
