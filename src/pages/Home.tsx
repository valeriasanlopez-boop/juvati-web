import { Link } from "react-router-dom";
import { CategoryTiles, FamilyRail, VideoBand } from "../components/Media";
import { hero, marquee, WHATSAPP_URL } from "../content";
import { videos } from "../media";
import { Seo } from "../seo";
import { organizationLd, websiteLd } from "../structured";

// Lo más vistoso del catálogo. El resto vive en /catalogo.
const featured = [
  "velas-cristal",
  "velas-religiosas",
  "osito-con-vela",
  "velas-de-flores",
  "sets-de-regalo",
  "budas",
  "figuras-religiosas",
  "camandulas",
];

function Hero() {
  return (
    <section className="hero">
      <video
        suppressHydrationWarning
        className="hero__video"
        src={videos.hero.src}
        poster={videos.hero.poster}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
      />
      <div className="hero__veil" />
      <div className="hero__copy">
        <h1>{hero.title}</h1>
        <div className="hero__actions">
          <Link className="btn btn--sand" to="/catalogo">
            Ver el catálogo
          </Link>
          <a className="btn btn--ghost" href={WHATSAPP_URL} target="_blank" rel="noreferrer">
            {hero.cta}
          </a>
        </div>
      </div>
    </section>
  );
}

function Marquee() {
  // El grupo se repite para que el desplazamiento sea continuo.
  const group = (hidden: boolean) => (
    <ul className="marquee__group" aria-hidden={hidden || undefined}>
      {marquee.map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ul>
  );
  return (
    <div className="marquee">
      <div className="marquee__track">
        {group(false)}
        {group(true)}
        {group(true)}
      </div>
    </div>
  );
}

function WholesaleTeaser() {
  return (
    <section className="teaser">
      <h2>¿Tienes una tienda o una idea?</h2>
      <p>
        Pedidos mayoristas desde 24 unidades, con descuento por volumen y producción personalizada.
      </p>
      <div className="teaser__actions">
        <a className="btn btn--plum" href={WHATSAPP_URL} target="_blank" rel="noreferrer">
          Solicita tu cotización
        </a>
        <Link className="teaser__link" to="/mayoristas">
          Cómo trabajamos
        </Link>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Seo
        title="Juvatí | Velas, marmolinas y piezas artesanales al por mayor en Medellín"
        description="Fábrica artesanal en Itagüí-Medellín: velas, yesos, marmolinas y accesorios hechos a mano para surtir tu tienda, desde 24 unidades, o para crear una colección exclusiva."
        path="/"
        jsonLd={[organizationLd(), websiteLd()]}
      />
      <Hero />
      <Marquee />
      <FamilyRail title="Lo más pedido" slugs={featured} />
      <CategoryTiles />
      <VideoBand />
      <WholesaleTeaser />
    </>
  );
}
