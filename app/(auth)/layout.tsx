import { AuthShell } from "@/features/auth/form/AuthShell";

/** Sign-in pages: the full logo, then the form on a card with a crowd of team avatars peeking over it. */
export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <AuthShell>{children}</AuthShell>;
}
