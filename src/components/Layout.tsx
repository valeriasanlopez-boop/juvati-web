import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useCart, CartDrawer } from "../cart";
import { coverOf, filters, inFilter, useCatalog } from "../catalog";
import type { FilterKey } from "../catalog";
import { announcements, contact, WHATSAPP_URL } from "../content";

function Wordmark() {
  return (
    <Link className="wordmark" to="/" aria-label="Juvatí, inicio">
      Juvatí
    </Link>
  );
}

function Chevron() {
  return (
    <svg className="chevron" viewBox="0 0 10 6" width="9" height="6" aria-hidden="true">
      <path d="m1 1 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

/** Panel del menú "Catálogo": lista a la izquierda, rejilla de fichas a la derecha que cambia al pasar el cursor. */
function Mega({ onNavigate }: { onNavigate: () => void }) {
  useCatalog();
  const [active, setActive] = useState<FilterKey>("velas");
  const tiles = inFilter(active);

  return (
    <div className="mega__inner">
      <ul className="mega__list">
        {filters.map((filter) => (
          <li key={filter.key}>
            <Link
              to={`/catalogo?cat=${filter.key}`}
              className={filter.key === active ? "is-active" : undefined}
              onMouseEnter={() => setActive(filter.key)}
              onFocus={() => setActive(filter.key)}
              onClick={onNavigate}
            >
              {filter.label}
            </Link>
          </li>
        ))}
        <li>
          <Link to="/catalogo" onClick={onNavigate}>
            Ver todo el catálogo
          </Link>
        </li>
      </ul>
      <ul className="mega__grid" key={active}>
        {tiles.slice(0, 10).map((family) => (
          <li key={family.slug}>
            <Link to={`/catalogo?cat=${active}&ver=${family.slug}`} onClick={onNavigate}>
              <span className="mega__image">
                <img src={coverOf(family)} alt="" loading="lazy" />
              </span>
              <span className="mega__label">{family.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SiteHeader({ isHome }: { isHome: boolean }) {
  const { count, setOpen: openCart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<number>(undefined);
  const { pathname, search } = useLocation();

  const open = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setMenuOpen(true);
  }, []);
  // Pequeña tolerancia para que el panel no parpadee al cruzar el espacio entre el enlace y el panel.
  const closeSoon = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMenuOpen(false), 140);
  }, []);
  const closeNow = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setMenuOpen(false);
    setMobileOpen(false);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(closeNow, [pathname, search, closeNow]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && closeNow();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeNow]);

  // Sobre el hero de la portada la cabecera es transparente; en cualquier otro caso es blanca.
  const naked = isHome && !scrolled && !menuOpen && !mobileOpen;
  const classes = ["site-header", naked ? "is-naked" : "", menuOpen ? "menu-active" : ""].join(" ");

  return (
    <div className={classes} onMouseLeave={closeSoon}>
      <div className="announce">
        {announcements.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </div>
      <header className="header">
        <div className="header__bar">
          <button
            type="button"
            className="header__burger"
            aria-label="Menú"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
          >
            {mobileOpen ? "Cerrar" : "Menú"}
          </button>
          <nav className="header__nav" aria-label="Principal">
            <Link
              to="/catalogo"
              className="header__link"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              onMouseEnter={open}
              onFocus={open}
            >
              Catálogo <Chevron />
            </Link>
            <NavLink to="/mayoristas" className="header__link" onMouseEnter={closeSoon}>
              Mayoristas
            </NavLink>
            <NavLink to="/nosotros" className="header__link" onMouseEnter={closeSoon}>
              Nosotros
            </NavLink>
          </nav>
          <Wordmark />
          <div className="header__meta">
            <a className="header__link header__wa" href={WHATSAPP_URL} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
            <button type="button" className="header__link header__cart" onClick={() => openCart(true)}>
              Carrito ({count})
            </button>
          </div>
        </div>
        <div className="mega" aria-hidden={!menuOpen} onMouseEnter={open} data-open={menuOpen}>
          <Mega onNavigate={closeNow} />
        </div>
        {mobileOpen && (
          <nav className="mobile-menu" aria-label="Menú móvil">
            {filters.map((filter) => (
              <Link key={filter.key} to={`/catalogo?cat=${filter.key}`}>
                {filter.label}
              </Link>
            ))}
            <Link to="/catalogo">Ver todo el catálogo</Link>
            <Link to="/mayoristas">Mayoristas</Link>
            <Link to="/nosotros">Nosotros</Link>
          </nav>
        )}
      </header>
    </div>
  );
}

const socials = [
  {
    label: "Instagram",
    href: contact.instagram,
    icon: (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" />
      </>
    ),
  },
  {
    label: "Facebook",
    href: contact.facebook,
    icon: <path d="M14 8.5h2.5V5H14a3.5 3.5 0 0 0-3.5 3.5V11H8v3.5h2.5V21H14v-6.5h2.5L17 11h-3V8.5a.5.5 0 0 1 .5-.5Z" />,
  },
  {
    label: "TikTok",
    href: contact.tiktok,
    icon: <path d="M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.6 2.2 4.2 5 4.4" />,
  },
];

/** Pie de página (referencia: earlofeast.com): contacto directo, enlaces clave, redes en iconos y logotipo gigante. */
function Footer() {
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__talk">
          <h2>¿Tienes una idea o quieres surtir tu tienda?</h2>
          <a className="footer__chat" href={WHATSAPP_URL} target="_blank" rel="noreferrer">
            <span>Escríbenos por WhatsApp</span>
            <span className="footer__chat-cta">Abrir chat</span>
          </a>
          <p className="footer__hint">Respondemos con precios por volumen y tiempos de producción.</p>
        </div>
      </div>

      <div className="footer__main">
        <div className="footer__brand">
          <ul className="footer__social">
            {socials.map((social) => (
              <li key={social.label}>
                <a href={social.href} target="_blank" rel="noreferrer" aria-label={social.label}>
                  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="icon">
                    {social.icon}
                  </svg>
                </a>
              </li>
            ))}
          </ul>
          <p className="footer__legal">
            © Juvatí {new Date().getFullYear()} | Todos los derechos reservados |{" "}
            <a href="https://juvati.odoo.com/terms" target="_blank" rel="noreferrer">
              Política de datos y términos
            </a>
          </p>
        </div>

        <nav className="footer__cols" aria-label="Pie de página">
          <ul>
            {filters.slice(0, 4).map((filter) => (
              <li key={filter.key}>
                <Link to={`/catalogo?cat=${filter.key}`}>{filter.label}</Link>
              </li>
            ))}
            <li>
              <Link to="/catalogo">Ver todo</Link>
            </li>
          </ul>
          <ul>
            <li>
              <Link to="/nosotros">Nosotros</Link>
            </li>
            <li>
              <Link to="/mayoristas">Mayoristas</Link>
            </li>
            <li>
              <a href={WHATSAPP_URL} target="_blank" rel="noreferrer">
                Contacto
              </a>
            </li>
            <li>
              <Link to="/mayoristas">Cambios y devoluciones</Link>
            </li>
          </ul>
          <ul>
            <li>{contact.address}</li>
            <li>
              <a href={contact.phoneHref}>{contact.phone}</a>
            </li>
            <li>
              <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </li>
          </ul>
        </nav>
      </div>

      <p className="footer__giant" aria-hidden="true">
        Juvatí
      </p>
    </footer>
  );
}

function FloatingWhatsApp() {
  return (
    <a className="wa-float" href={WHATSAPP_URL} target="_blank" rel="noreferrer">
      Escríbenos por WhatsApp
    </a>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const isHome = pathname === "/";

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={isHome ? "layout layout--home" : "layout"}>
      <SiteHeader isHome={isHome} />
      <main>
        <Outlet />
      </main>
      <Footer />
      <FloatingWhatsApp />
      <CartDrawer />
    </div>
  );
}
