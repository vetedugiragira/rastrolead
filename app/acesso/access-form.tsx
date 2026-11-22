"use client";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import styles from "./access.module.css";

export function AccessForm() {
  const [isVisible, setIsVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setError("");
    const password = new FormData(event.currentTarget).get("password");

    try {
      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (response.ok) {
        window.location.assign("/");
        return;
      }

      const data = await response.json().catch(() => null);
      setError(data?.error || "Não foi possível entrar. Tente novamente.");
    } catch {
      setError("A conexão falhou. Tente novamente.");
    }

    setIsSubmitting(false);
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label htmlFor="access-password">Senha de acesso</label>
      <div className={styles.inputGroup}>
        <input
          id="access-password"
          name="password"
          type={isVisible ? "text" : "password"}
          autoComplete="current-password"
          required
          maxLength={1024}
          disabled={isSubmitting}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "access-error" : undefined}
          onChange={() => setError("")}
        />
        <button
          type="button"
          className={styles.passwordToggle}
          aria-label={isVisible ? "Ocultar senha" : "Mostrar senha"}
          onClick={() => setIsVisible((visible) => !visible)}
        >
          {isVisible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error && <p id="access-error" className={styles.error} role="alert">{error}</p>}
      <button className={styles.submit} type="submit" disabled={isSubmitting}>
        {isSubmitting && <LoaderCircle size={17} className={styles.spinner} aria-hidden="true" />}
        {isSubmitting ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
