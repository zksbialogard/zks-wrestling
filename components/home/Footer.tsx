import Link from "next/link";

const footerLinks = [
  { href: "/klub/o-klubie", label: "O nas" },
  { href: "/aktualnosci", label: "Aktualności" },
  { href: "/pobierz", label: "Pobierz aplikację" },
];

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-zks-gold-mid/20 bg-zks-charcoal">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 px-4 py-10 text-center sm:px-6">
        <p className="font-[family-name:var(--font-heading)] text-sm font-bold uppercase tracking-[0.18em] text-white">
          ZKS Białogard
        </p>
        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-zks-text-muted">
          {footerLinks.map((link) => (
            <Link key={link.href} href={link.href} className="transition hover:text-zks-gold-bright">
              {link.label}
            </Link>
          ))}
        </nav>
        <p className="text-xs text-zks-text-muted">© 2026 ZKS Białogard</p>
      </div>
    </footer>
  );
}
