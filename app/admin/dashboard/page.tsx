import { requireStaffOrAdmin, getCurrentUser } from '@/lib/auth/actions';

export default async function AdminDashboard() {
  await requireStaffOrAdmin();
  const user = await getCurrentUser();

  return (
    <div className="p-8">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">Operations</h1>
      <p className="text-neutral-600 mb-6 text-sm">KPI tiles and problem queue will live here. (Hi, {user?.email || 'staff'})</p>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        {[
          { label: "Active shipments", value: "—" },
          { label: "Items in yard", value: "—" },
          { label: "Containers loading", value: "—" },
          { label: "Problems flagged", value: "—" },
          { label: "Revenue this month", value: "—" },
        ].map((k, i) => (
          <div key={i} className="rounded-2xl bg-white border p-4">
            <div className="text-xs text-neutral-500">{k.label}</div>
            <div className="text-3xl font-mono mt-1">{k.value}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border bg-white p-6">
        <div className="font-medium mb-2">Problem queue (stub)</div>
        <div className="text-sm text-neutral-500">
          This will show rejected docs, VIN mismatches, unpaid balances, and stuck shipments. Clickable to filtered shipment lists.
        </div>
      </div>

      <div className="mt-6 flex gap-3">
        <a href="/admin/shipments" className="inline-flex h-9 items-center rounded border px-3 text-sm hover:bg-white">View all shipments</a>
        <a href="/admin/yard" className="inline-flex h-9 items-center rounded border px-3 text-sm hover:bg-white">Go to yard queue</a>
      </div>
    </div>
  );
}
