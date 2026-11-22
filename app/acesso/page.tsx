import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LockKeyhole, Radar } from "lucide-react";
import { getAccessConfiguration, hasValidSession, SESSION_COOKIE } from "@/lib/access";
import { AccessForm } from "./access-form";
import styles from "./access.module.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Acesso",
  robots: { index: false, follow: false },
};

export default async function AccessPage() {
  const access = getAccessConfiguration();
  if (access.mode === "demo") redirect("/");

  if (access.mode === "protected") {
    const cookieStore = await cookies();
    if (hasValidSession(cookieStore.get(SESSION_COOKIE)?.value, access.signingKey)) redirect("/");
  }

  return (
    <main className={styles.page}>
      <section className={styles.brandPanel} aria-label="RastroLead">
        <div className={styles.rings} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className={styles.brand}>
          <span className={styles.brandIcon} aria-hidden="true"><Radar size={25} strokeWidth={2.25} /></span>
          RastroLead
        </div>
      </section>

      <section className={styles.formPanel}>
        <div className={styles.formCard}>
          <span className={styles.lock} aria-hidden="true"><LockKeyhole size={23} /></span>
          <h1>Acesse seu painel</h1>
          {access.mode === "invalid" ? (
            <p className={styles.configNotice} role="alert">
              Configure a senha de acesso e um segredo de sessão com pelo menos 32 caracteres no servidor.
            </p>
          ) : (
            <>
              <p className={styles.intro}>Informe a senha do seu espaço de trabalho no RastroLead.</p>
              <AccessForm />
            </>
          )}
        </div>
      </section>
    </main>
  );
}
