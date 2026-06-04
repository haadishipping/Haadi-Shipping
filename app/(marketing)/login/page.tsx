export default function Login() {
  return (
    <div className="max-w-sm mx-auto px-6 py-20">
      <h1 className="text-2xl font-semibold tracking-tight mb-2">Log in</h1>
      <p className="text-sm text-neutral-600 mb-6">Customer and Staff login. Real Supabase Auth flows will be implemented next.</p>

      <div className="space-y-3">
        <input placeholder="you@example.com" className="w-full rounded border px-4 h-11 text-sm" disabled />
        <input type="password" placeholder="Password" className="w-full rounded border px-4 h-11 text-sm" disabled />
        <button disabled className="w-full h-11 rounded bg-neutral-900 text-white text-sm">Log in (coming soon)</button>
      </div>
      <div className="mt-4 text-sm">
        New? <a href="/signup" className="underline">Create a customer account</a>
      </div>
    </div>
  );
}
