import type { ReactNode } from "react";
import { Boxes, ChartColumn, ShieldCheck, ShoppingCart } from "lucide-react";

const features = [
  { icon: Boxes, text: "Track every product and stock movement" },
  { icon: ShoppingCart, text: "Record sales in seconds" },
  { icon: ChartColumn, text: "See what is selling and what is running low" },
  { icon: ShieldCheck, text: "Separate access for admins and staff" },
];

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-zinc-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -top-32 -left-32 size-96 rounded-full bg-emerald-500/30 blur-3xl motion-safe:animate-pulse" />
        <div className="absolute -right-24 -bottom-24 size-80 rounded-full bg-teal-400/20 blur-3xl motion-safe:animate-pulse" />

        <div className="relative flex items-center gap-2 text-lg font-semibold">
          <Boxes className="size-6 text-emerald-400" />
          Inventory
        </div>

        <div className="relative space-y-8">
          <h2 className="max-w-md text-4xl font-semibold tracking-tight motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
            Know what you have and what you sold.
          </h2>
          <ul className="space-y-4">
            {features.map(({ icon: Icon, text }, index) => (
              <li
                key={text}
                className="flex items-center gap-3 text-zinc-300 fill-mode-both motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-left-4 motion-safe:duration-500"
                style={{ animationDelay: `${200 + index * 120}ms` }}
              >
                <span className="rounded-lg bg-white/10 p-2">
                  <Icon className="size-4 text-emerald-400" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-zinc-500">
          Inventory and sales management
        </p>
      </section>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500">
          <div className="space-y-2">
            <Boxes className="mb-6 size-8 text-emerald-600 lg:hidden" />
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
