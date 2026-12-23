"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { IconType } from "react-icons";
import {
  FiArrowUpRight,
  FiGithub,
  FiGlobe,
  FiLinkedin,
  FiMail,
  FiShield,
  FiTwitter,
  FiYoutube,
} from "react-icons/fi";
import { RevealFade } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/shared/SectionHeader";
import { Button } from "@/components/ui/Button";
import { ContactVerificationModal } from "@/components/ui/ContactVerificationModal";
import { SOCIAL_LINKS } from "@/lib/constants";
import sendEmail from "@/lib/resend";
import type { CmsSocialLink, CmsStaticStats } from "@/types";

const BUILTIN_SOCIAL_ICONS: Record<string, IconType> = {
  github: FiGithub,
  linkedin: FiLinkedin,
  mail: FiMail,
  globe: FiGlobe,
  twitter: FiTwitter,
  youtube: FiYoutube,
  shield: FiShield,
  GitHub: FiGithub,
  LinkedIn: FiLinkedin,
  Email: FiMail,
};

const DEFAULT_SOCIAL_DESCRIPTIONS: Record<string, string> = {
  GitHub: "Code & open-source work",
  LinkedIn: "Professional network",
  Email: "Fastest for project inquiries",
};

type ContactFormValues = {
  name: string;
  email: string;
  subject: string;
  message: string;
  website: string;
};

type ContactFormErrors = Partial<Record<keyof ContactFormValues, string>>;

type NotificationType = "success" | "error" | null;

type Notification = {
  type: NotificationType;
  message: string;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELD_ORDER: Array<keyof ContactFormValues> = ["name", "email", "subject", "message"];

interface ContactSectionProps {
  socialLinks?: CmsSocialLink[];
  staticStats?: CmsStaticStats;
  availabilityText?: string;
  focusText?: string;
}

export function ContactSection({
  socialLinks,
  availabilityText = "available · replies ~24h",
  focusText = "system architecture & defensive security",
}: ContactSectionProps) {
  const [values, setValues] = useState<ContactFormValues>({
    name: "",
    email: "",
    subject: "",
    message: "",
    website: "",
  });
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [notification, setNotification] = useState<Notification>({
    type: null,
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerificationOpen, setIsVerificationOpen] = useState(false);

  const links: CmsSocialLink[] =
    socialLinks && socialLinks.length > 0
      ? socialLinks
      : SOCIAL_LINKS.map((l) => ({
          id: l.label.toLowerCase(),
          label: l.label,
          href: l.href,
          description: DEFAULT_SOCIAL_DESCRIPTIONS[l.label] ?? "",
          icon_kind: "builtin",
          icon_ref: l.label.toLowerCase(),
        }));

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;

    setValues((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => {
      if (!current[name as keyof ContactFormValues]) {
        return current;
      }

      const next = { ...current };
      delete next[name as keyof ContactFormValues];
      return next;
    });
  };

  const validate = (formValues: ContactFormValues): ContactFormErrors => {
    const nextErrors: ContactFormErrors = {};

    if (!formValues.name.trim()) {
      nextErrors.name = "Name is required.";
    } else if (formValues.name.trim().length > 80) {
      nextErrors.name = "Name must be 80 characters or less.";
    }

    if (!formValues.email.trim()) {
      nextErrors.email = "Email is required.";
    } else if (formValues.email.trim().length > 120) {
      nextErrors.email = "Email must be 120 characters or less.";
    } else if (!EMAIL_REGEX.test(formValues.email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (formValues.subject.trim().length > 120) {
      nextErrors.subject = "Subject must be 120 characters or less.";
    }

    if (!formValues.message.trim()) {
      nextErrors.message = "Message is required.";
    } else if (formValues.message.trim().length < 10) {
      nextErrors.message = "Message must be at least 10 characters.";
    } else if (formValues.message.length > 2000) {
      nextErrors.message = "Message must be 2000 characters or less.";
    }

    return nextErrors;
  };

  useEffect(() => {
    if (notification.type) {
      const timer = setTimeout(() => {
        setNotification({ type: null, message: "" });
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [notification.type]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors = validate(values);
    setErrors(nextErrors);

    const firstInvalidField = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstInvalidField) {
      const fieldElement = event.currentTarget.elements.namedItem(firstInvalidField);
      if (fieldElement instanceof HTMLElement) {
        fieldElement.focus();
      }
      return;
    }

    setIsVerificationOpen(true);
  };

  const handleVerifiedSend = async (turnstileToken: string) => {
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.set("name", values.name);
      formData.set("email", values.email);
      formData.set("subject", values.subject);
      formData.set("message", values.message);
      formData.set("website", values.website);
      formData.set("cf-turnstile-response", turnstileToken);

      const response = await sendEmail(formData);

      if (response?.success) {
        setIsVerificationOpen(false);
        setNotification({
          type: "success",
          message: "Message sent! I'll get back to you soon.",
        });
        setValues({
          name: "",
          email: "",
          subject: "",
          message: "",
          website: "",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      className="scroll-mt-[var(--nav-height)] border-t border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-16 sm:px-8 lg:py-20"
    >
      <div className="container-width">
        <SectionHeader
          title="Get in touch"
          description="Reach out about engineering roles, security work, or technical collaboration."
        />

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start lg:gap-14">
          <RevealFade>
            <div aria-live="polite" className={notification.type ? "mb-4" : "sr-only"}>
              {notification.type ? (
                <div
                  className={`rounded-2xl border px-4 py-3 text-sm ${
                    notification.type === "success"
                      ? "border-[var(--color-success)] bg-[var(--color-surface)] text-[var(--color-success)]"
                      : "border-[var(--color-danger)] bg-[var(--color-surface)] text-[var(--color-danger)]"
                  }`}
                >
                  {notification.message}
                </div>
              ) : null}
            </div>

            <form
              className="apple-surface relative space-y-5 rounded-3xl p-6 sm:p-8"
              noValidate
              onSubmit={handleSubmit}
            >
              <div>
                <label
                  htmlFor="contact-name"
                  className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]"
                >
                  Name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  required
                  value={values.name}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "contact-name-error" : undefined}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-[border-color] duration-150 focus:border-[var(--color-border-hover)]"
                  placeholder="Your name…"
                />
                {errors.name ? (
                  <p
                    id="contact-name-error"
                    className="mt-1.5 text-xs text-[var(--color-danger)]"
                  >
                    {errors.name}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]"
                >
                  Email
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  maxLength={120}
                  required
                  value={values.email}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "contact-email-error" : undefined}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-[border-color] duration-150 focus:border-[var(--color-border-hover)]"
                  placeholder="you@example.com"
                />
                {errors.email ? (
                  <p
                    id="contact-email-error"
                    className="mt-1.5 text-xs text-[var(--color-danger)]"
                  >
                    {errors.email}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]"
                >
                  Subject
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  autoComplete="off"
                  maxLength={120}
                  value={values.subject}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.subject)}
                  aria-describedby={errors.subject ? "contact-subject-error" : undefined}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-[border-color] duration-150 focus:border-[var(--color-border-hover)]"
                  placeholder="Project, role, or inquiry…"
                />
                {errors.subject ? (
                  <p
                    id="contact-subject-error"
                    className="mt-1.5 text-xs text-[var(--color-danger)]"
                  >
                    {errors.subject}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="mb-1.5 block text-sm font-medium text-[var(--color-text-primary)]"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  minLength={10}
                  maxLength={2000}
                  required
                  rows={6}
                  value={values.message}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "contact-message-error" : undefined}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-secondary)] px-4 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] transition-[border-color] duration-150 focus:border-[var(--color-border-hover)]"
                  placeholder="Tell me about your project, timeline, and goals…"
                />
                <div className="mt-1.5 flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    {errors.message ? (
                      <p
                        id="contact-message-error"
                        className="text-xs text-[var(--color-danger)]"
                      >
                        {errors.message}
                      </p>
                    ) : null}
                  </div>
                  <p className="shrink-0 font-mono text-xs tabular-nums text-[var(--color-text-muted)]">
                    {values.message.length} / 2000
                  </p>
                </div>
              </div>

              <div
                className="pointer-events-none absolute h-0 w-0 opacity-0"
                aria-hidden="true"
              >
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={values.website}
                  onChange={handleChange}
                />
              </div>

              <Button type="submit" variant="primary" disabled={isSubmitting}>
                {isSubmitting ? "Sending…" : "Send message"}
              </Button>
            </form>
          </RevealFade>

          <RevealFade delay={0.08} className="min-w-0 lg:pt-2">
            <aside className="min-w-0">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-success)]"
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-[var(--color-text-primary)]">
                  {availabilityText}
                </span>
              </div>
              {focusText ? (
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {focusText}
                </p>
              ) : null}

              <div className="mt-7 divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
                {links.map((link) => {
                  const Icon =
                    BUILTIN_SOCIAL_ICONS[link.icon_ref] ?? BUILTIN_SOCIAL_ICONS[link.label];
                  const isExternal = link.href.startsWith("http");

                  return (
                    <a
                      key={link.id}
                      href={link.href}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noreferrer" : undefined}
                      className="group flex min-h-[60px] items-center gap-3.5 py-4 transition-colors duration-150 hover:text-[var(--color-accent)]"
                    >
                      {link.icon_kind === "uploaded" && Boolean(link.icon_ref.trim()) ? (
                        /* eslint-disable-next-line @next/next/no-img-element -- supports uploaded SVG and WebP social icons */
                        <img
                          src={link.icon_ref}
                          alt=""
                          width={20}
                          height={20}
                          className="h-5 w-5 shrink-0 object-contain"
                        />
                      ) : Icon ? (
                        <Icon
                          size={20}
                          aria-hidden="true"
                          className="shrink-0 text-[var(--color-text-secondary)] transition-colors duration-150 group-hover:text-[var(--color-accent)]"
                        />
                      ) : null}
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium text-[var(--color-text-primary)] transition-colors duration-150 group-hover:text-[var(--color-accent)]">
                          {link.label}
                        </span>
                        {link.description ? (
                          <span className="block truncate text-xs text-[var(--color-text-muted)]">
                            {link.description}
                          </span>
                        ) : null}
                      </span>
                      <FiArrowUpRight
                        size={16}
                        aria-hidden="true"
                        className="shrink-0 text-[var(--color-text-muted)] transition-[color,transform] duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--color-accent)]"
                      />
                    </a>
                  );
                })}
              </div>
            </aside>
          </RevealFade>
        </div>
      </div>

      <ContactVerificationModal
        open={isVerificationOpen}
        siteKey={process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY || ""}
        onClose={() => setIsVerificationOpen(false)}
        onConfirm={handleVerifiedSend}
      />
    </section>
  );
}
