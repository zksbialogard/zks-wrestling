import AdminSectionHub from "@/components/admin/AdminSectionHub";
import { ADMIN_LUDZIE_LINKS } from "@/lib/admin-nav";

export default function AdminPeoplePage() {
  return (
    <AdminSectionHub
      title="Ludzie"
      description="Zawodnicy i rodzice w jednym miejscu."
      items={ADMIN_LUDZIE_LINKS}
    />
  );
}
