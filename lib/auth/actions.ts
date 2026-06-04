'use server';

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import type { UserRole } from '@/types/supabase';

export async function signUpCustomer(formData: FormData) {
  const supabase = await createClient();

  const name = formData.get('name') as string;
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  if (!name || !email || !password || !confirmPassword) {
    return { error: 'All fields are required.' };
  }
  if (password !== confirmPassword) {
    return { error: 'Passwords do not match.' };
  }
  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters.' };
  }

  // Create auth user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // emailRedirectTo can be set for email confirmation
    },
  });

  if (authError) {
    return { error: authError.message };
  }

  if (!authData.user) {
    return { error: 'Failed to create account. Please try again.' };
  }

  // Create corresponding customer profile row
  // Note: We rely on auth.uid() being set after successful signup (may require email confirm depending on project settings)
  const userId = authData.user.id;

  const { error: customerError } = await supabase
    .from('customers')
    .insert({
      auth_id: userId,
      name: name.trim(),
    });

  if (customerError) {
    // If duplicate or RLS issue etc., we can clean but in practice auth user is created
    // Best effort
    console.error('Failed to create customer profile:', customerError);
    // Still sign the user in if possible? Return error for now.
    return { error: 'Account created but profile setup failed. Please contact support or try logging in.' };
  }

  // If signup with auto session (email confirm off in Supabase project settings)
  if (authData.session) {
    redirect('/customer/dashboard');
  }

  // Otherwise, typically needs email confirmation - guide user
  return { success: 'Account created. Please check your email to confirm your account before logging in.' };
}

export async function signIn(formData: FormData) {
  const supabase = await createClient();

  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message || 'Invalid email or password.' };
  }

  if (!data.user) {
    return { error: 'Sign in failed.' };
  }

  // Determine role and redirect accordingly (follows prompt)
  // Check staff first
  const { data: staffData } = await supabase
    .from('staff')
    .select('role')
    .eq('auth_id', data.user.id)
    .single();

  if (staffData) {
    // staff or admin go to /admin/dashboard (per spec / prompt)
    redirect('/admin/dashboard');
  }

  // Assume customer (or unknown - fallback to customer dashboard)
  const { data: cust } = await supabase
    .from('customers')
    .select('id')
    .eq('auth_id', data.user.id)
    .single();

  if (cust) {
    redirect('/customer/dashboard');
  }

  // No profile yet - fallback
  redirect('/customer/dashboard');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}

export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getCurrentUserRole(): Promise<UserRole> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  // Check if staff first
  const { data: staff } = await supabase
    .from('staff')
    .select('role')
    .eq('auth_id', user.id)
    .single();

  if (staff) {
    return staff.role; // 'staff' | 'admin'
  }

  // Check customer
  const { data: customer } = await supabase
    .from('customers')
    .select('id')
    .eq('auth_id', user.id)
    .single();

  if (customer) {
    return 'customer';
  }

  return null;
}

export async function requireCustomer() {
  const role = await getCurrentUserRole();
  if (role !== 'customer') {
    redirect('/login');
  }
}

export async function requireStaffOrAdmin() {
  const role = await getCurrentUserRole();
  if (role !== 'staff' && role !== 'admin') {
    redirect('/login');
  }
}

/**
 * Send password reset email.
 * User will receive email with link pointing to our /reset-password page.
 */
export async function requestPasswordReset(formData: FormData) {
  const supabase = await createClient();
  const email = formData.get('email') as string;

  if (!email) {
    return { error: 'Email is required.' };
  }

  // origin for redirect URL in email link
  const origin = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const redirectTo = `${origin}/reset-password`;

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo,
  });

  if (error) {
    // Still succeed silently for security (don't reveal if user exists)
    return { success: 'If an account exists for this email, you will receive reset instructions.' };
  }

  return { success: 'If an account exists for this email, you will receive reset instructions.' };
}

/**
 * Complete password reset using the token hash from Supabase auth callback.
 * Supabase SSR in App Router typically passes the tokens via URL hash on the client.
 * The update happens on client with updateUser but here we provide server-friendly helper if needed.
 * For traditional flow we use client updateUser from reset-password page.
 */
export async function updatePassword(newPassword: string) {
  const supabase = await createClient();

  if (!newPassword || newPassword.length < 6) {
    return { error: 'Password must be at least 6 characters.' };
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });

  if (error) {
    return { error: error.message };
  }

  // After successful password change, sign out the recovery session or redirect to login
  // The session is temporary recovery; best to redirect to login
  await supabase.auth.signOut();
  redirect('/login');
}
