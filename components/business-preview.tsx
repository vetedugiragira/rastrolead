import { ArrowDown, ArrowRight, Clock3, ExternalLink, MapPin, Phone, Star } from "lucide-react";
import { useId, type CSSProperties } from "react";
import { whatsappLink } from "../lib/contact";
import { isEstablishmentPhoto } from "../lib/establishment-photo";
import { getThemeContent, safeImageUrl, safeWebUrl } from "../lib/site-theme";
import type { DemoSite } from "../lib/types";
import styles from "./business-preview.module.css";

interface BusinessPreviewProps {
  site: DemoSite;
  mode?: "desktop" | "mobile";
  embedded?: boolean;
}

function contrastColor(color: string) {
  const adjusted = (offset: number) => {
    const value = Number.parseInt(color.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * adjusted(1) + 0.7152 * adjusted(3) + 0.0722 * adjusted(5);
  return luminance > 0.179 ? "#12151a" : "#ffffff";
}

function PhotoCredit({ photo }: { photo?: NonNullable<DemoSite["lead"]["photos"]>[number] }) {
  if (!photo?.attribution) return null;
  const profileUrl = safeWebUrl(photo.attributionUrl);
  return profileUrl
    ? <a href={profileUrl} target="_blank" rel="noopener noreferrer">{photo.attribution}</a>
    : <span>{photo.attribution}</span>;
}

export function BusinessPreview({ site, mode = "desktop", embedded = false }: BusinessPreviewProps) {
  const id = useId();
  const aboutId = `${id}-sobre`;
  const highlightsId = `${id}-destaques`;
  const contactId = `${id}-contato`;
  const { lead } = site;
  const isExample = lead.source === "demo";
  const template = getThemeContent(site.theme, lead.category);
  const heroImage = isEstablishmentPhoto(site) ? safeImageUrl(site.heroImage) : undefined;
  const photo = lead.photos?.find((item) => safeImageUrl(item.url) === heroImage);
  const whatsApp = whatsappLink(lead);
  const directions = safeWebUrl(lead.mapsUrl)
    || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([lead.address || lead.name, lead.city].filter(Boolean).join(", "))}`;
  const Rating = isExample ? "div" : "a";
  const colors = {
    "--business-primary": site.primaryColor,
    "--business-accent": site.accentColor,
    "--business-on-primary": contrastColor(site.primaryColor),
    "--business-on-accent": contrastColor(site.accentColor),
  } as CSSProperties;

  return (
    <article className={styles.site} style={colors} data-theme={site.theme} data-device={mode} data-embedded={embedded}>
      {!embedded && (
        <div className={styles.banner}>
          <span>Prévia exclusiva criada para <strong>{lead.name}</strong>{isExample && " · Dados ilustrativos"}</span>
          <a href="#ativar">Ativar este site oficialmente <ArrowRight size={15} aria-hidden="true" /></a>
        </div>
      )}

      <header className={styles.header}>
        <a href={`#${id}`} className={styles.brand}>{lead.name}</a>
        <nav aria-label="Navegação do site">
          <a href={`#${aboutId}`}>Sobre</a>
          <a href={`#${highlightsId}`}>{template.navigation}</a>
          <a href={`#${contactId}`}>Contato</a>
        </nav>
        <a href={whatsApp || `#${contactId}`} target={whatsApp ? "_blank" : undefined} rel={whatsApp ? "noopener noreferrer" : undefined} className={styles.navAction}>{whatsApp ? "WhatsApp" : "Fale conosco"}</a>
      </header>

      <section id={id} className={styles.hero}>
        <figure className={styles.heroMedia}>
          {/* External Google and operator-provided photos are loaded directly by the visitor. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {heroImage && <img src={heroImage} alt={`Foto de ${lead.name}`} fetchPriority={embedded ? "auto" : "high"} referrerPolicy="no-referrer" />}
          {photo?.attribution && <figcaption className={styles.photoCredit}><PhotoCredit photo={photo} /></figcaption>}
        </figure>
        <div className={styles.heroText}>
          <p className={styles.category}>{lead.category}</p>
          <h1>{site.headline}</h1>
          <p className={styles.subtitle}>{site.subheadline}</p>
          <div className={styles.heroActions}>
            <a className={styles.button} href={whatsApp || `#${contactId}`} target={whatsApp ? "_blank" : undefined} rel={whatsApp ? "noopener noreferrer" : undefined}>
              {site.cta} <ArrowRight size={17} aria-hidden="true" />
            </a>
            <a className={styles.sectionLink} href={`#${highlightsId}`}><ArrowDown size={15} aria-hidden="true" /> Conheça mais</a>
          </div>
        </div>
      </section>

      <section className={styles.about} id={aboutId}>
        <div>
          <p className={styles.eyebrow}>Sobre a empresa</p>
          <h2>{lead.name}</h2>
        </div>
        <div>
          <p>{site.about}</p>
          {typeof lead.rating === "number" && (
            <Rating className={styles.rating} {...(!isExample ? { href: directions, target: "_blank", rel: "noopener noreferrer" } : {})}>
              <Star size={17} aria-hidden="true" fill="currentColor" />
              <strong>{lead.rating.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong>
              <span>{lead.reviewCount ? `${lead.reviewCount.toLocaleString("pt-BR")} ` : ""}{isExample ? "avaliações de exemplo" : "avaliações no Google"}</span>
            </Rating>
          )}
        </div>
      </section>

      <section className={styles.highlights} id={highlightsId}>
        <h2>{template.section}</h2>
        <div className={styles.cards}>
          {site.highlights.map((item, index) => (
            <div className={styles.card} key={index}>
              <div className={styles.cardIcon}><ArrowRight aria-hidden="true" size={19} /></div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {Boolean(lead.reviews?.length) && (
        <section className={styles.reviews}>
          <h2>{isExample ? "Avaliações de exemplo" : "Avaliações no Google"}</h2>
          <div className={styles.cards}>
            {lead.reviews?.slice(0, 3).map((review, index) => {
              const profile = safeWebUrl(review.url);
              return (
                <figure className={styles.card} key={index}>
                  <div className={styles.rating} aria-label={`Nota ${review.rating} de 5`}>
                    <Star size={16} aria-hidden="true" fill="currentColor" />
                    <strong>{review.rating.toLocaleString("pt-BR")}/5</strong>
                  </div>
                  <blockquote>{review.text}</blockquote>
                  <figcaption>{profile ? <a href={profile} target="_blank" rel="noopener noreferrer">{review.author}</a> : review.author}</figcaption>
                </figure>
              );
            })}
          </div>
        </section>
      )}

      <section className={styles.contact} id={contactId}>
        <div className={styles.contactTitle}>
          <p className={styles.eyebrow}>Contato e localização</p>
          <h2>Estamos aqui para atender você</h2>
          {!isExample && <a href={directions} target="_blank" rel="noopener noreferrer" className={styles.button}>Como chegar <ExternalLink size={16} aria-hidden="true" /></a>}
        </div>
        <div className={styles.contactOptions}>
          <div>
            <MapPin aria-hidden="true" size={21} />
            <div><h3>{isExample ? "Endereço de exemplo" : lead.address ? "Endereço" : "Cidade"}</h3><p>{lead.address || lead.city}</p></div>
          </div>
          {lead.hours?.length ? (
            <div>
              <Clock3 aria-hidden="true" size={21} />
              <div><h3>Horário de funcionamento</h3><ul>{lead.hours.map((hour) => <li key={hour}>{hour}</li>)}</ul></div>
            </div>
          ) : null}
          {whatsApp && (
            <div><Phone aria-hidden="true" size={21} /><div><h3>WhatsApp</h3><a href={whatsApp} target="_blank" rel="noopener noreferrer">Iniciar conversa</a></div></div>
          )}

        </div>
      </section>

      <footer className={styles.footer}>
        <strong>{lead.name}</strong>
        <span>{lead.city}</span>
      </footer>
    </article>
  );
}
