import Link from "next/link";

const footerLinks = [
  { href: "/klub/o-klubie", label: "O klubie" },
  { href: "/aktualnosci", label: "Aktualności" },
  { href: "/pobierz", label: "Pobierz aplikację" },
];

export default function Footer() {
  return (
    <footer className="mt-10 w-full border-t border-yellow-500 py-10 text-center text-gray-400">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <nav className="mb-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm">
          {footerLinks.map((link) => (
            <Link key={link.href} href={link.href} className="transition hover:text-white">
              {link.label}
            </Link>
          ))}
        </nav>
        © 2026 ZKS Białogard
      </div>
    </footer>
  );
}