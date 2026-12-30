"use client";

import { useHealth } from "@/hooks/useHealth";

export default function Home() {
  const message = useHealth();

  return <main className="p-8 text-xl">{message}</main>;
}
