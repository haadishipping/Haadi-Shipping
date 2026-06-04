export default function Signup() {
  return (
    <div className="max-w-sm mx-auto px-6 py-20">
      <h1 className="text-2xl font-semibold tracking-tight mb-2">Create your account</h1>
      <p className="text-sm text-neutral-600 mb-6">Customer signup only in this phase. Staff accounts are created by admins.</p>

      <div className="space-y-3">
        <input placeholder="Full name" className="w-full rounded border px-4 h-11 text-sm" disabled />
        <input placeholder="you@example.com" className="w-full rounded border px-4 h-11 text-sm" disabled />
        <input type="password" placeholder="Password" className="w-full rounded border px-4 h-11 text-sm" disabled />
        <button disabled className="w-full h-11 rounded bg-neutral-900 text-white text-sm">Sign up (coming soon)</button>
      </div>
      <div className="mt-4 text-sm text-neutral-600">Already have an account? <a href="/login" className="underline">Log in</a></div>
    </div>
  );
}
