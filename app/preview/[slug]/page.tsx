import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpRight, CheckCircle2, Rocket } from "lucide-react";
import { BusinessPreview } from "../../../components/business-preview";
import { safeWebUrl } from "../../../lib/site-theme";
import { getSiteBySlug } from "../../../lib/store";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface PreviewPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ativacao?: string | string[] }>;
}

export async function generateMetadata({ params }: PreviewPageProps): Promise<Metadata> {
  const { slug } = await params;
  const site = getSiteBySlug(slug);
  if (!site?.published) return { title: "Prévia indisponível", robots: { index: false, follow: false } };
  return {
    title: `${site.lead.name} | Prévia do site`,
    description: site.subheadline,
    robots: { index: false, follow: false },
    openGraph: { title: `Uma prévia para ${site.lead.name}`, description: site.subheadline },
  };
}

export default async function PreviewPage({ params, searchParams }: PreviewPageProps) {
  const { slug } = await params;
  const site = getSiteBySlug(slug);
  if (!site?.published) notFound();
  const { ativacao } = await searchParams;
  const requested = ativacao === "solicitada" && site.activationRequestedAt;
  const contact = safeWebUrl(process.env.RASTROLEAD_ACTIVATION_URL);

  return (
    <main>
      <BusinessPreview site={site} />
      <section className={styles.activation} id="ativar" aria-labelledby="titulo-ativacao">
        <div className={styles.icon}>
          {requested ? <CheckCircle2 size={24} aria-hidden="true" /> : <Rocket size={24} aria-hidden="true" />}
        </div>
        <div className={styles.text}>
          <h2 id="titulo-ativacao">{requested ? "Solicitação registrada" : "Quer ativar este site?"}</h2>
          <p>
            {requested
              ? "Quem preparou a prévia já pode ver seu interesse em ativar o site."
              : `Registre seu interesse na ativação da prévia de ${site.lead.name}.`}
          </p>
        </div>
        {requested
          ? contact && <a href={contact} target="_blank" rel="noopener noreferrer">Falar sobre a ativação <ArrowUpRight size={17} aria-hidden="true" /></a>
          : (
            <form method="post" action={`/preview/${encodeURIComponent(slug)}/activation`}>
              <button type="submit">Solicitar ativação <ArrowUpRight size={17} aria-hidden="true" /></button>
            </form>
          )}
      </section>
    </main>
  );
}
