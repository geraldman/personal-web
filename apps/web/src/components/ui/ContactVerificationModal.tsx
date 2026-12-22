"use client";

import { useCallback, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ModalShell } from "@/components/ui/ModalShell";
import { Turnstile } from "@/components/ui/Turnstile";

type ModalStatus = "verifying" | "verified" | "sending" | "error";

interface ContactVerificationModalProps {
  open: boolean;
  siteKey: string;
  onClose: () => void;
  onConfirm: (token: string) => Promise<void>;
}

function ContactVerificationBody({
  siteKey,
  onConfirm,
}: {
  siteKey: string;
  onConfirm: (token: string) => Promise<void>;
}) {
  const [status, setStatus] = useState<ModalStatus>("verifying");
  const [token, setToken] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [widgetKey, setWidgetKey] = useState(0);

  const handleVerify = useCallback((nextToken: string) => {
    setToken(nextToken);
    setStatus("verified");
    setErrorMessage(null);
  }, []);

  const handleTurnstileError = useCallback(() => {
    setToken(null);
    setStatus("error");
    setErrorMessage("Security verification failed. Please try again.");
  }, []);

  const handleTurnstileExpire = useCallback(() => {
    setToken(null);
    setStatus("error");
    setErrorMessage("Security verification expired. Please try again.");
  }, []);

  const handleRetry = () => {
    setStatus("verifying");
    setErrorMessage(null);
    setWidgetKey((current) => current + 1);
  };

  const handleConfirm = async () => {
    if (!token) {
      return;
    }

    setStatus("sending");
    setErrorMessage(null);

    try {
      await onConfirm(token);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to send message. Please try again.";
      setStatus("error");
      setErrorMessage(message);
    }
  };

  return (
    <div className="flex flex-col items-center">
      <div aria-live="polite" className="w-full text-center">
        <p className="mb-4 text-sm text-[var(--color-text-secondary)]">
          {status === "verified"
            ? "You're verified. Send your message when you're ready."
            : status === "sending"
              ? "Sending your message…"
              : "Confirm you're human before your message is sent."}
        </p>

        {errorMessage ? (
          <p className="mb-4 text-xs text-[var(--color-danger)]">{errorMessage}</p>
        ) : null}
      </div>

      {status !== "error" ? (
        <div className="mb-4">
          <Turnstile
            key={widgetKey}
            siteKey={siteKey}
            onVerify={handleVerify}
            onError={handleTurnstileError}
            onExpire={handleTurnstileExpire}
          />
        </div>
      ) : null}

      {status === "error" ? (
        <Button type="button" variant="outlined" onClick={handleRetry} className="w-full">
          Retry
        </Button>
      ) : null}

      {status === "verified" ? (
        <Button type="button" variant="primary" onClick={handleConfirm} className="w-full">
          Send Message
        </Button>
      ) : null}

      {status === "sending" ? (
        <Button type="button" variant="primary" disabled className="w-full">
          Sending…
        </Button>
      ) : null}
    </div>
  );
}

export function ContactVerificationModal({
  open,
  siteKey,
  onClose,
  onConfirm,
}: ContactVerificationModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Verify you're human"
      subtitle="Security check"
      ariaLabel="Verify you're human"
      maxWidthClass="max-w-sm"
    >
      {open ? <ContactVerificationBody siteKey={siteKey} onConfirm={onConfirm} /> : null}
    </ModalShell>
  );
}
