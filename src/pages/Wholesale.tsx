import type { ReactNode } from "react";
import { whatsappLink, wholesaleMessages } from "../catalog";
import { benefits, cta, paths, policies, process } from "../content";
import { Seo } from "../seo";

const DEFAULT_LINK = whatsappLink(wholesaleMessages.general);

function Paths() {
  const { catalog, custom } = paths;
  return (
    <section className="section" id="caminos">
      <h2 className="section__title">{paths.title}</h2>
      <div className="tiles">
        <article className="tile tile--cream">
          <h3>{catalog.title}</h3>
          <p>{catalog.body}</p>
          <ul className="list">
            {catalog.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="tile__note">
            <h4>{catalog.note.title}</h4>
            {catalog.note.body.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </article>
        <article className="tile tile--plum">
          <h3>{custom.title}</h3>
          <p>{custom.body}</p>
          <p className="tile__lead">{custom.listTitle}</p>
          <ul className="list list--two">
            {custom.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>{custom.closing}</p>
        </article>
      </div>
    </section>
  );
}

function Process() {
  return (
    <section className="section section--cream" id="proceso">
      <h2 className="section__title">{process.title}</h2>
      <ol className="steps">
        {process.steps.map((step, index) => (
          <li className="step" key={step.title}>
            <span className="step__n">{index + 1}</span>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
            {step.list && (
              <ul className="list list--compact">
                {step.list.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

const icons: Record<string, ReactNode> = {
  units: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
    </>
  ),
  discount: (
    <>
      <path d="M5 19 19 5" />
      <circle cx="7" cy="7" r="2.5" />
      <circle cx="17" cy="17" r="2.5" />
    </>
  ),
  cash: (
    <>
      <rect x="3" y="7" width="18" height="10" rx="1.5" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  custom: (
    <>
      <path d="M12 3c2.6 3 4 5.2 4 7.5a4 4 0 0 1-8 0C8 8.2 9.4 6 12 3Z" />
      <path d="M6 20h12" />
    </>
  ),
  truck: (
    <>
      <path d="M3 6h11v10H3zM14 10h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </>
  ),
};

function Benefits() {
  return (
    <section className="benefits" aria-labelledby="beneficios-title">
      <h2 id="beneficios-title" className="section__title">
        {benefits.title}
      </h2>
      <ul className="benefits__list">
        {benefits.items.map((item) => (
          <li key={item.label}>
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" className="icon">
              {icons[item.icon]}
            </svg>
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Policies() {
  return (
    <section className="section policies" id="condiciones">
      <h2 className="section__title">{policies.title}</h2>
      <div className="policies__grid">
        <ul className="policies__intro">
          {policies.intro.map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
        <div className="accordion">
          {policies.sections.map((section) => (
            <details key={section.title}>
              <summary>{section.title}</summary>
              <div className="accordion__body">
                {section.paragraphs.map((text) => (
                  <p key={text}>{text}</p>
                ))}
                <p className="accordion__lead">{section.listTitle}</p>
                <ul className="list list--compact">
                  {section.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                {section.secondList && (
                  <>
                    <p className="accordion__lead">{section.secondListTitle}</p>
                    <ul className="list list--compact">
                      {section.secondList.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function QuickChat() {
  const options = [
    { title: "Quiero surtir mi tienda", body: "Con productos de nuestro catálogo.", message: wholesaleMessages.catalog },
    { title: "Quiero una colección propia", body: "Diseñada contigo, de la idea a la entrega.", message: wholesaleMessages.custom },
    { title: "Tengo una pregunta", body: "Mínimos, envíos, tiempos o precios.", message: wholesaleMessages.general },
  ];
  return (
    <section className="section quickchat" id="escribenos">
      <h2 className="section__title">Escríbenos con un clic</h2>
      <p className="quickchat__lead">Elige lo que te describe y WhatsApp se abre con el mensaje ya escrito. Solo tienes que enviarlo.</p>
      <div className="quickchat__grid">
        {options.map((option) => (
          <a key={option.title} className="quickchat__card" href={whatsappLink(option.message)} target="_blank" rel="noreferrer">
            <b>{option.title}</b>
            <span>{option.body}</span>
            <em>Abrir WhatsApp →</em>
          </a>
        ))}
      </div>
    </section>
  );
}

function Cta() {
  return (
    <section className="cta">
      <h2>{cta.title}</h2>
      <p>{cta.body}</p>
      <a className="btn btn--sand" href={DEFAULT_LINK} target="_blank" rel="noreferrer">
        {cta.button}
      </a>
    </section>
  );
}

export default function Wholesale() {
  return (
    <>
      <Seo
        title="Velas y piezas artesanales al por mayor en Medellín | Juvatí"
        description="Surte tu tienda con velas, marmolinas y accesorios artesanales de Itagüí-Medellín desde 24 unidades, con descuento por volumen, o desarrolla una colección exclusiva con Juvatí."
        path="/mayoristas"
      />
      <section className="page-title">
        <h1>Velas y piezas artesanales al por mayor</h1>
        <p>
          Surte tu tienda con nuestro catálogo o desarrolla una colección exclusiva. Te acompañamos desde la idea hasta la
          entrega.
        </p>
        <a className="btn btn--sand" href={DEFAULT_LINK} target="_blank" rel="noreferrer">
          Línea WhatsApp
        </a>
      </section>
      <QuickChat />
      <Paths />
      <Process />
      <Benefits />
      <Policies />
      <Cta />
    </>
  );
}
