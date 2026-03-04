"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Package,
  ArrowLeftRight,
  Tag,
  Truck,
  Settings2,
  ShoppingBag,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Estoque", icon: Package },
  { href: "/stock/movements", label: "Movimentações", icon: ArrowLeftRight },
  { href: "/settings/categories", label: "Categorias", icon: Tag },
  { href: "/settings/suppliers", label: "Fornecedores", icon: Truck },
  { href: "/settings/custom-fields", label: "Campos Personalizados", icon: Settings2 },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-56 flex-col border-r bg-white dark:bg-gray-900">
      {/* Logo */}
      <div className="flex h-14 items-center gap-2 border-b px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <ShoppingBag className="h-4 w-4" />
        </div>
        <span className="font-semibold text-sm">Loja de Roupas</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 p-2">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
                isActive
                  ? "bg-primary/10 font-medium text-primary"
                  : "text-muted-foreground hover:bg-gray-100 hover:text-foreground dark:hover:bg-gray-800"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
