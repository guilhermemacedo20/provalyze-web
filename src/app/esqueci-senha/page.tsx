"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { authService } from "@/services/auth.service";
import { extractErrorMessage } from "@/lib/extract-error-message";
import { TermsPolicyModal } from "@/components/ui/TermsPolicyModal";
import { isPasswordStrong } from "@/lib/password-validate";
import { PasswordChecks } from "@/components/auth/PasswordChecks";

type Step = "email" | "reset";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN_SECONDS = 60;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsSection, setTermsSection] = useState<"terms" | "privacy" | null>(
    null,
  );
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  const allChecksMet = isPasswordStrong(newPassword);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const handleResendCode = async () => {
    setResetError(null);
    setSendingEmail(true);
    try {
      await authService.forgotPassword(email.trim());
      setDigits(Array(6).fill(""));
      setResendIn(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      console.error("Erro ao reenviar código:", err);
      setResetError(extractErrorMessage(err));
    } finally {
      setSendingEmail(false);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);

    if (!email.trim()) {
      setEmailError("Informe seu e-mail.");
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setEmailError("Informe um e-mail válido.");
      return;
    }

    setSendingEmail(true);
    try {
      await authService.forgotPassword(email.trim());
      setResendIn(RESEND_COOLDOWN_SECONDS);
      setStep("reset");
    } catch (err) {
      console.error("Erro ao solicitar recuperação:", err);
      setEmailError(extractErrorMessage(err));
    } finally {
      setSendingEmail(false);
    }
  };

  const cleanFields = () => {
    setEmail("");
    setNewPassword("");
    setAcceptedTerms(false);
    setConfirmPassword("");
    setDigits(Array(6).fill(""));

    setStep("email");
  };

  const handleDigitChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);

    if (digit && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);

    const code = digits.join("");

    if (code.length < 6) {
      setResetError("Informe o código completo de 6 dígitos.");
      return;
    }
    if (!allChecksMet) {
      setResetError("A senha não atende aos requisitos listados abaixo.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError("As senhas não coincidem.");
      return;
    }
    if (!acceptedTerms) {
      setResetError(
        "Você precisa aceitar os Termos de Uso e a Política de Privacidade.",
      );
      return;
    }

    setResetting(true);
    try {
      await authService.resetPassword({
        email: email.trim(),
        code,
        newPassword,
        acceptTerms: true,
      });
      router.push("/login?success=password");
    } catch (err) {
      console.error("Erro ao redefinir senha:", err);
      setResetError(extractErrorMessage(err));
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-[440px] rounded-lg border border-border bg-surface p-8 shadow-sm">
        {step === "email" ? (
          <form onSubmit={handleSendEmail}>
            <h1 className="mb-2 text-center text-base font-bold text-foreground">
              Esqueci minha senha
            </h1>
            <p className="mb-6 text-sm text-muted">
              Digite seu e-mail para receber o código de confirmação.
            </p>

            <div className="mb-6 flex flex-col gap-1.5">
              <label
                htmlFor="email"
                className="text-[13px] font-medium text-foreground"
              >
                E-mail institucional
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="professor@escola.edu.br"
                className="rounded-md border border-border bg-surface px-3.5 py-3 text-sm text-foreground placeholder:text-muted"
              />
            </div>

            {emailError && (
              <p className="mb-4 text-[13px] text-danger">{emailError}</p>
            )}

            <div className="flex items-center justify-between">
              <Link
                href="/login"
                className="rounded-md border border-border px-[18px] py-2.5 text-[13px] font-semibold text-foreground hover:bg-background"
              >
                Voltar
              </Link>
              <button
                type="submit"
                disabled={sendingEmail}
                className="rounded-md bg-primary px-[18px] py-2.5 text-[13px] font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {sendingEmail ? "Enviando..." : "Confirmar"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleConfirmReset}>
            <h1 className="mb-2 text-center text-base font-bold text-foreground">
              Nova senha
            </h1>
            <p className="mb-6 text-sm text-muted">
              Digite o código de confirmação e sua nova senha.
            </p>

            <div className="mb-6 flex justify-between gap-2">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputsRef.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(index, e)}
                  className="h-[41px] w-full rounded-md border border-border bg-surface text-center text-sm text-foreground"
                />
              ))}
            </div>

            <div className="-mt-4 mb-6 text-right">
              <button
                type="button"
                onClick={handleResendCode}
                disabled={resendIn > 0 || sendingEmail}
                className="text-[13px] font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
              >
                {resendIn > 0
                  ? `Reenviar código em ${resendIn}s`
                  : sendingEmail
                    ? "Enviando..."
                    : "Reenviar código"}
              </button>
            </div>

            <div className="mb-2 flex flex-col gap-1.5">
              <label
                htmlFor="new-password"
                className="text-[13px] font-medium text-foreground"
              >
                Senha
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-md border border-border bg-surface px-3.5 py-3 pr-10 text-sm text-foreground"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="mb-4">
              <PasswordChecks password={newPassword} />
            </div>

            <div className="mb-4 flex flex-col gap-1.5">
              <label
                htmlFor="confirm-password"
                className="text-[13px] font-medium text-foreground"
              >
                Confirmar senha
              </label>
              <div className="relative">
                <input
                  id="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-md border border-border bg-surface px-3.5 py-3 pr-10 text-sm text-foreground"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                  aria-label={
                    showConfirmPassword ? "Ocultar senha" : "Mostrar senha"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            <label className="mb-6 flex items-start gap-2 text-[12px] text-muted">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 rounded accent-primary"
              />
              <span>
                Li e aceito os{" "}
                <button
                  type="button"
                  onClick={() => setTermsSection("terms")}
                  className="font-medium text-primary hover:underline"
                >
                  Termos de Uso
                </button>{" "}
                e a{" "}
                <button
                  type="button"
                  onClick={() => setTermsSection("privacy")}
                  className="font-medium text-primary hover:underline"
                >
                  Política de Privacidade
                </button>{" "}
                (LGPD).
              </span>
            </label>

            {resetError && (
              <p className="mb-4 text-[13px] text-danger">{resetError}</p>
            )}

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => cleanFields()}
                className="rounded-md border border-border px-[18px] py-2.5 text-[13px] font-semibold text-foreground hover:bg-background"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={resetting}
                className="rounded-md bg-primary px-[18px] py-2.5 text-[13px] font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
              >
                {resetting ? "Salvando..." : "Confirmar"}
              </button>
            </div>
          </form>
        )}
      </div>

      <TermsPolicyModal
        open={termsSection !== null}
        section={termsSection ?? "terms"}
        onSectionChange={setTermsSection}
        onClose={() => setTermsSection(null)}
      />
    </div>
  );
}
