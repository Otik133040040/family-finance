export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-light-background px-page-margin py-section">
      {children}
    </main>
  );
}
