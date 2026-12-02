import TopNav from "@/components/layout/TopNav";

export default function AccountLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopNav />
      <main className="flex w-full flex-1 flex-col">{children}</main>
    </div>
  );
}
