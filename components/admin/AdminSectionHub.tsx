import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { PanelPage } from "@/components/layout/PanelLayout";
import type { AdminSectionLink } from "@/lib/admin-nav";

type AdminSectionHubProps = {
  title: string;
  description: string;
  items: AdminSectionLink[];
  extra?: ReactNode;
};

export default function AdminSectionHub({ title, description, items, extra }: AdminSectionHubProps) {
  return (
    <PanelPage>
      <AdminPageHeader title={title} description={description} />
      {extra}

      <div className="grid gap-4 md:grid-cols-2">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-xl border border-zks-gold-mid/15 bg-zks-black p-5 transition hover:border-zks-gold-mid/40"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-gold text-zks-black">
                  <Icon className="h-6 w-6" />
                </div>
                <ChevronRight className="h-5 w-5 text-zks-text-muted transition group-hover:text-zks-gold-bright" />
              </div>
              <h2 className="mt-5 font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zks-text-muted">{item.description}</p>
            </Link>
          );
        })}
      </div>
    </PanelPage>
  );
}
