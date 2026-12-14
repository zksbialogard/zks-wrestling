import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import AdminPageHeader from "@/components/admin/AdminPageHeader";
import { PanelPage } from "@/components/layout/PanelLayout";
import NavGlyph from "@/components/ui/NavGlyph";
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

      <div className="hub-grid">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <Link key={item.href} href={item.href} className="hub-link">
              <NavGlyph icon={Icon} active size="md" />
              <span className="hub-link-copy">
                <h2 className="hub-link-title">{item.title}</h2>
                <p className="hub-link-text">{item.description}</p>
              </span>
              <ChevronRight className="hub-link-chevron" strokeWidth={2.25} />
            </Link>
          );
        })}
      </div>
    </PanelPage>
  );
}
