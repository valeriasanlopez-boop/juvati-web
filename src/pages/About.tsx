import { coverOf, findFamily, useCatalog } from "../catalog";
import { about, WHATSAPP_URL } from "../content";
import { aboutVideoId, siteImages, youtubeEmbed } from "../media";
import { Seo } from "../seo";

const photosFor = () => {
  const photo = (slug: string, caption: string) => {
    const family = findFamily(slug);
    return family ? [{ src: coverOf(family), alt: caption.replace(/\.$/, ""), caption }] : [];
  };
  return [
    {
      src: siteImages.working,
      alt: "Valeria armando una pieza en su mesa de trabajo",
      caption: "Valeria armando una pieza en su mesa de trabajo.",
    },
    {
      src: siteImages.workbench,
      alt: "Mesa de trabajo con pinturas, pinceles y figuras",
      caption: "Pinturas, pinceles y figuras en proceso.",
    },
    ...photo("velas-cristal", "Velas cristal."),
    ...photo("pulseras", "Pulseras."),
  ];
};

export default function About() {
  useCatalog();
  const { workshop } = about;
  const processPhotos = photosFor();
  return (
    <>
      <Seo
        title="Nosotros | Juvatí, taller artesanal en Itagüí-Medellín"
        description="Conoce a Valeria y el taller de Juvatí en Itagüí-Medellín: velas, marmolinas y piezas decorativas hechas a mano, con acompañamiento de la idea a la entrega."
        path="/nosotros"
        image={siteImages.valeria}
      />
      <section className="about-hero">
        <h1>{about.title}</h1>
        <p>{about.intro}</p>
      </section>

      {/* Foto grande + columna de texto estrecha */}
      <section className="about-split">
        <figure className="about-split__media">
          <img src={siteImages.valeria} alt="Valeria, fundadora de Juvatí" loading="lazy" />
        </figure>
        <div className="about-text">
          <h2>{about.maker.title}</h2>
          {about.maker.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      </section>

      {/* Texto a la izquierda, video a la derecha, cita debajo */}
      <section className="about-split about-split--reverse">
        <div className="about-text">
          <h2>{about.idea.title}</h2>
          <p>{about.idea.body}</p>
        </div>
        <div className="about-split__media about-video">
          <iframe
            src={youtubeEmbed(aboutVideoId)}
            title="Juvatí, donde las historias comienzan"
            loading="lazy"
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      </section>

      <blockquote className="about-quote">
        <p>“{about.quote}”</p>
        <footer>Juvatí</footer>
      </blockquote>

      {/* Pilares: foto arriba y panel crema con la palabra centrada */}
      <section className="about-pillars">
        <h2>{about.mission.title}</h2>
        <p className="about-pillars__lead">{about.mission.body}</p>
        <ul>
          {about.words.flatMap((word) => {
            const family = findFamily(word.family);
            return family
              ? [
                  <li key={word.label}>
                    <img src={coverOf(family)} alt="" loading="lazy" />
                    <h3>{word.label}</h3>
                  </li>,
                ]
              : [];
          })}
        </ul>
        <p className="about-pillars__note">{about.wordsNote}</p>
      </section>

      {/* Texto corto a la izquierda y una tira de fotos 4:5 que se desliza, con pie de foto */}
      <section className="about-process">
        <div className="about-text">
          <p className="about-label">{workshop.label}</p>
          <h2>{workshop.title}</h2>
          {workshop.body.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
        <ul className="about-process__strip" aria-label="Fotos del taller">
          {processPhotos.map((photo) => (
            <li key={photo.caption}>
              <span className="about-process__frame">
                <img src={photo.src} alt={photo.alt} loading="lazy" />
              </span>
              <p>{photo.caption}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="cta">
        <h2>{about.cta.title}</h2>
        <p>{about.cta.body}</p>
        <a className="btn btn--sand" href={WHATSAPP_URL} target="_blank" rel="noreferrer">
          {about.cta.button}
        </a>
      </section>
    </>
  );
}
