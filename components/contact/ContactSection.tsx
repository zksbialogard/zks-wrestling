"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ExternalLink } from "lucide-react";

import ContactForm from "./ContactForm";
import ClubMap from "./ClubMap";
import {
  clubContact,
  contactChannels,
  contactIntro,
} from "./contact-content";

type ContactSectionProps = {
  variant?: "home" | "page";
};

export default function ContactSection({ variant = "page" }: ContactSectionProps) {
  const isPage = variant === "page";

  if (!isPage) {
    return (
      <section className="relative w-full overflow-hidden py-16 sm:py-20">
        <div className="absolute inset-0 z-0 bg-gradient-to-b from-zks-black via-zks-black-soft to-zks-black" />
        <div
          className="relative z-10 mx-auto w-full max-w-3xl text-center"
          style={{ paddingInline: "1.5rem" }}
        >
          <p className="zks-label">{contactIntro.label}</p>
          <h2 className="mt-4 font-[family-name:var(--font-heading)] text-3xl font-bold uppercase text-white sm:text-4xl">
            {clubContact.name}
          </h2>
          <p className="mt-4 text-base text-zks-text sm:text-lg">
            {clubContact.street}, {clubContact.city}
          </p>
          <a
            href={clubContact.phoneHref}
            className="mt-2 inline-block text-base text-zks-gold-bright sm:text-lg"
          >
            {clubContact.phone}
          </a>
          <div className="mt-8">
            <Link
              href="/kontakt"
              className="zks-btn-primary inline-flex items-center gap-2 text-sm"
              style={{ padding: "0.9rem 1.75rem" }}
            >
              Napisz do nas
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className={`relative w-full overflow-hidden ${
        isPage ? "pb-16 sm:pb-24" : "flex justify-center py-20 sm:py-24 lg:py-28"
      }`}
    >
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-zks-black via-zks-black-soft to-zks-black" />
      <div className="pointer-events-none absolute -left-24 top-24 z-0 h-72 w-72 rounded-full bg-zks-gold/10 blur-[120px]" />
      <div className="pointer-events-none absolute -right-20 bottom-10 z-0 h-80 w-80 rounded-full bg-zks-gold-deep/10 blur-[130px]" />

      <div
        className={
          isPage
            ? "relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6"
            : "relative z-10 mx-auto w-[min(56rem,calc(100%-2rem))] shrink-0 px-4 sm:w-[min(56rem,calc(100%-3rem))] sm:px-6"
        }
      >
        <motion.header
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className={`mb-12 text-center sm:mb-16 ${
            isPage ? "mx-auto max-w-3xl" : "mx-auto w-full max-w-3xl"
          }`}
        >
          <p className="zks-label">{contactIntro.label}</p>
          <h1
            className={`mt-4 font-[family-name:var(--font-heading)] font-bold uppercase leading-[1.1] text-white ${
              isPage ? "text-3xl sm:text-5xl lg:text-6xl" : "text-3xl sm:text-5xl"
            }`}
          >
            {contactIntro.title}{" "}
            <span className="text-gradient-gold">{contactIntro.titleAccent}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zks-text sm:text-lg">
            {contactIntro.lead}
          </p>
        </motion.header>

        <div className="flex w-full justify-center">
          <div
            className={`grid gap-6 sm:grid-cols-2 sm:gap-7 lg:gap-8 ${
              isPage
                ? "w-full max-w-5xl lg:grid-cols-2 xl:grid-cols-4"
                : "w-full"
            }`}
          >
          {contactChannels.map((channel, index) => {
            const Icon = channel.icon;

            return (
              <motion.div
                key={channel.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08, duration: 0.45 }}
                whileHover={{ y: -4 }}
                className={`relative z-10 zks-card flex h-full flex-col p-5 sm:p-6 ${
                  isPage ? "" : "items-center text-center"
                }`}
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.04] text-zks-gold-mid ring-1 ring-inset ring-zks-gold-mid/35">
                  <Icon className="h-5 w-5" strokeWidth={2.25} />
                </div>

                <h2 className="font-[family-name:var(--font-heading)] text-base font-bold uppercase text-white sm:text-lg">
                  {channel.title}
                </h2>

                <div className="mt-3 flex-1 space-y-1 text-sm leading-relaxed text-zks-text">
                  {channel.lines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>

                {channel.action && (
                  <a
                    href={channel.action.href}
                    target={channel.action.external ? "_blank" : undefined}
                    rel={channel.action.external ? "noopener noreferrer" : undefined}
                    className={`mt-4 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-zks-gold-bright transition hover:text-zks-gold-highlight ${
                      isPage ? "" : "justify-center"
                    }`}
                  >
                    {channel.action.label}
                    {channel.action.external && <ExternalLink className="h-3.5 w-3.5" />}
                  </a>
                )}
              </motion.div>
            );
          })}
          </div>
        </div>

        <div className="mt-12 grid gap-8 lg:mt-16 lg:grid-cols-[1fr_1.1fr] lg:gap-10">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="space-y-6"
            >
              <ClubMap />

              <div className="zks-card p-6 sm:p-7">
                <h3 className="font-[family-name:var(--font-heading)] text-lg font-bold uppercase text-white">
                  Dołącz do ZKS
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zks-text-muted sm:text-base">
                  Chcesz zapisać dziecko na treningi? Załóż konto rodzica w aplikacji
                  klubowej — to najszybsza droga do zgłoszeń i informacji o zawodach.
                </p>
                <Link
                  href="/rejestracja"
                  className="zks-btn-primary mt-5 inline-flex items-center gap-2 px-6 py-3 text-xs sm:text-sm"
                >
                  Rejestracja online
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <ContactForm />
            </motion.div>
          </div>
      </div>
    </section>
  );
}
