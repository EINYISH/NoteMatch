import type { ReactNode } from "react";

export default async function AdminConsoleLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <div>{children}</div>;
}
