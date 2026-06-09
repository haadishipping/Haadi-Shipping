import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  const isCustomerRoute = pathname.startsWith('/customer');
  const isAdminRoute = pathname.startsWith('/admin');
  const isProtected = isCustomerRoute || isAdminRoute;

  const isAuthPage = pathname === '/login' || pathname === '/signup' || pathname === '/forgot-password' || pathname === '/reset-password';

  // Allow public marketing pages, track, services, etc. freely
  // Logged-in users should not stay on auth pages — redirect them
  if (isAuthPage && user) {
    // Determine role from DB (staff has role entry)
    const { data: staff } = await supabase
      .from('staff')
      .select('role')
      .eq('auth_id', user.id)
      .maybeSingle();

    const redirectUrl = staff ? '/admin/dashboard' : '/customer/dashboard';
    return NextResponse.redirect(new URL(redirectUrl, request.url));
  }

  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // Role protection for /admin routes: user must be listed in staff table
  if (isAdminRoute && user) {
    const { data: staff } = await supabase
      .from('staff')
      .select('id, role')
      .eq('auth_id', user.id)
      .maybeSingle();

    if (!staff) {
      // Not staff/admin: redirect to customer area
      const url = request.nextUrl.clone();
      url.pathname = '/customer/dashboard';
      return NextResponse.redirect(url);
    }
  }

  // (Optional future) could also ensure /customer only if customer exists, but for now allow any auth

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|pdf)$).*)',
  ],
};
