import AdminSectionHub from "@/components/admin/AdminSectionHub";
import PeopleLookup from "@/components/admin/PeopleLookup";
import { ADMIN_LUDZIE_LINKS } from "@/lib/admin-nav";

export default function AdminPeoplePage() {
  return (
    <AdminSectionHub
      title="Ludzie"
      description="Wpisz nazwisko, żeby zobaczyć telefon, składkę i najbliższy zapis."
      items={ADMIN_LUDZIE_LINKS}
      extra={<PeopleLookup />}
    />
  );
}
