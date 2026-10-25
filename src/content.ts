// Contenido tomado de https://juvati.odoo.com/about-us
export const WHATSAPP_URL = `https://wa.me/573018914590?text=${encodeURIComponent("Hola Juvatí, vi su página y quisiera más información.")}`;

// Imagen temporal servida desde el sitio actual de Juvatí. Reemplazar por fotografía propia.
export const HERO_IMAGE = "https://juvati.odoo.com/web/image/2784-1eb42483/11.png";

export const contact = {
  phone: "+57 3018914590",
  phoneHref: "tel:+573018914590",
  email: "juvati.handmade@gmail.com",
  address: "Itaguí-Medellín, Antioquia, Colombia",
  instagram: "https://www.instagram.com/juvati_candles/",
  facebook: "http://facebook.com/profile.php?id=100064933814076&locale=es_LA",
  tiktok: "http://tiktok.com/@juvati_candles",
};

export const announcements = [
  "Envíos locales y nacionales",
  "Compra mayorista desde 24 unidades",
];

export const hero = {
  title: "Impulsa tu negocio con creaciones hechas para destacar",
  body: "Cada proyecto comienza con una idea. Ya sea que desees incorporar nuestros productos a tu tienda o desarrollar una colección completamente nueva, en Juvatí te acompañamos en cada etapa para crear piezas artesanales que aporten valor a tu marca y sorprendan a tus clientes.",
  cta: "Línea WhatsApp",
};

export const marquee = [
  "Hecho a mano en Itaguí-Medellín",
  "Velas, accesorios, marmolinas y piezas decorativas",
  "Colecciones permanentes",
  "Producción personalizada",
  "Envíos locales y nacionales",
];

export const paths = {
  title: "Dos maneras de crecer junto a Juvatí",
  catalog: {
    title: "Elige productos de nuestro catálogo",
    body: "Accede a nuestras colecciones de velas, accesorios, marmolinas y piezas decorativas para surtir tu negocio con productos artesanales listos para comercializar.",
    items: [
      "Colecciones permanentes.",
      "Referencias surtidas o de una misma línea.",
      "Reposición de inventario.",
      "Descuentos por volumen.",
    ],
    note: {
      title: "No solo fabricamos productos; desarrollamos ideas.",
      body: [
        "Cada proyecto recibe acompañamiento desde el primer momento para garantizar que el resultado represente la esencia de tu negocio y cumpla con los estándares de calidad de Juvatí.",
        "No importa si tienes una referencia clara o solo una idea inicial. Nuestro equipo te ayudará a definir materiales, acabados, procesos y alternativas para hacerla realidad.",
      ],
    },
  },
  custom: {
    title: "Desarrolla una colección exclusiva",
    body: "Si buscas ofrecer algo único, podemos crear productos desde cero a partir de tu idea.",
    listTitle: "Trabajamos con:",
    items: [
      "Fotografías.",
      "Videos.",
      "Bocetos.",
      "Imágenes generadas con IA.",
      "Moodboards.",
      "Referencias de Pinterest.",
      "Muestras físicas.",
      "Descripciones escritas.",
      "Conceptos de marca.",
      "Ideas completamente nuevas.",
    ],
    closing:
      "Nuestro objetivo es convertir una idea en un producto listo para comercializar.",
  },
};

export const process = {
  title: "Así trabajamos contigo",
  steps: [
    {
      title: "Hablemos de tu proyecto",
      body: "Comparte tus ideas, referencias o selecciona productos de nuestro catálogo.",
    },
    {
      title: "Recibe una propuesta",
      body: "Analizamos la viabilidad del proyecto y elaboramos una cotización con materiales, cantidades mínimas, tiempos de producción y recomendaciones.",
    },
    {
      title: "Confirmación del pedido",
      body: "Una vez aprobada la propuesta, se realiza el anticipo correspondiente para iniciar la producción.",
      list: [
        "40 % para productos del catálogo.",
        "60 % para desarrollos completamente personalizados o que requieran nuevos moldes, diseños o procesos especiales.",
      ],
    },
    {
      // El texto original omite el título de este paso; lo inferimos de la lista que lo acompaña.
      title: "Producción a tu medida",
      body: "Definimos contigo cada detalle del producto:",
      list: [
        "Colores.",
        "Aromas.",
        "Materiales.",
        "Tamaños.",
        "Acabados.",
        "Empaques.",
        "Etiquetas.",
        "Presentaciones.",
      ],
    },
    {
      title: "Revisión y entrega",
      body: "Antes del despacho realizamos un control de calidad y compartimos el estado final del pedido cuando el proyecto lo requiera.",
    },
  ],
};

export const benefits = {
  title: "Beneficios para pedidos mayoristas",
  items: [
    { icon: "units", label: "Compra desde 24 unidades" },
    { icon: "discount", label: "Descuento por volumen" },
    { icon: "cash", label: "Beneficio por pago de contado" },
    { icon: "custom", label: "Producción personalizada" },
    { icon: "truck", label: "Envíos locales y nacionales" },
  ],
};

export const policies = {
  title: "Ten en cuenta",
  intro: [
    "Los tiempos de producción varían según la cantidad, complejidad y nivel de personalización del pedido.",
    "Algunos desarrollos personalizados pueden requerir cantidades mínimas diferentes debido a procesos, moldes o materiales específicos.",
    "Las cotizaciones tienen una vigencia determinada y están sujetas a disponibilidad de materiales.",
  ],
  sections: [
    {
      title: "Cambios y devoluciones",
      paragraphs: [
        "Debido a que los pedidos al por mayor se fabrican exclusivamente para cada cliente, no es posible solicitar devoluciones por cambios de opinión, cancelaciones posteriores a la aprobación o variaciones en la demanda del negocio.",
        "Antes de iniciar producción se enviará la cotización y, cuando aplique, muestras digitales o fotografías para aprobación.",
        "Una vez aprobado el diseño y recibido el anticipo, comienza la fabricación.",
      ],
      listTitle: "Las devoluciones únicamente procederán cuando:",
      list: [
        "El producto recibido sea diferente al solicitado.",
        "El pedido llegue incompleto.",
        "Exista un defecto de fabricación.",
        "Se presente alguna situación contemplada por la legislación colombiana.",
      ],
    },
    {
      title: "Garantía",
      paragraphs: ["Todos nuestros productos son revisados antes de ser enviados."],
      listTitle: "La garantía aplica cuando el producto presenta:",
      list: [
        "Defectos de fabricación.",
        "Daños ocasionados durante el proceso de elaboración.",
        "Errores atribuibles a Juvatí.",
      ],
      secondListTitle: "La garantía no cubre:",
      secondList: [
        "Daños ocasionados por mal uso.",
        "Caídas o golpes.",
        "Exposición a humedad, fuego o temperaturas extremas cuando el producto no está diseñado para ello.",
        "Desgaste natural por el uso.",
        "Daños ocasionados por terceros durante el transporte cuando el cliente decide utilizar un transportador diferente al recomendado por Juvatí.",
      ],
    },
    {
      title: "PQR",
      paragraphs: [
        "Si deseas presentar una petición, queja, reclamo o sugerencia, puedes comunicarte con nosotros a través de cualquiera de nuestros canales oficiales.",
      ],
      listTitle: "Incluye, si es posible:",
      list: [
        "Número del pedido.",
        "Nombre del comprador.",
        "Fotografías del producto (cuando aplique).",
        "Descripción detallada de la situación.",
      ],
    },
  ],
};

export const cta = {
  title: "Tu próximo proyecto puede comenzar con una conversación",
  body: "Ya sea para surtir tu tienda, desarrollar una nueva línea de productos o dar vida a una idea completamente original, estaremos encantados de acompañarte en cada paso del proceso.",
  button: "Solicita aquí tu cotización",
};

// Condensado de https://juvati.odoo.com/nosotros
export const about = {
  title: "Donde las historias comienzan",
  intro:
    "Piezas artesanales hechas con intención, para acompañar momentos y permanecer en la memoria.",
  maker: {
    title: "Hola, soy Valeria",
    paragraphs: [
      "Soy la persona detrás de cada creación de Juvatí. Desde pequeña disfrutaba imaginar, diseñar, crear y regalar, y ese hobby de fechas importantes se volvió una forma de conectar con quienes también buscan expresar lo que sienten.",
      "Juvatí ha crecido gracias a la confianza de quienes nos permiten hacer parte de sus historias.",
    ],
  },
  idea: {
    title: "Todo comenzó con una idea sencilla: conectar",
    body: "Crear con las manos es entender lo que algo aparentemente simple puede llegar a significar.",
  },
  quote:
    "Los regalos más valiosos no siempre son los más grandes, sino aquellos que logran transmitir un sentimiento, acompañar un momento y permanecer en la memoria.",
  mission: {
    title: "Nuestra misión",
    body: "Crear piezas artesanales que transformen los pequeños detalles en experiencias con significado, acompañando momentos, celebraciones y nuevos comienzos.",
  },
  words: [
    { label: "Recordar", family: "velas-cristal" },
    { label: "Sentir", family: "velas-religiosas" },
    { label: "Agradecer", family: "sets-de-regalo" },
    { label: "Unir", family: "pulseras" },
  ],
  wordsNote: "Eso es lo que transforma algo material en una historia que perdura.",
  workshop: {
    label: "Itaguí-Medellín",
    title: "Desde el taller",
    body: [
      "Cada proyecto representa una oportunidad para escuchar una historia, comprender una intención y convertirla en un detalle único.",
      "Estudio ingeniería, así que combino lo creativo con el pensamiento estructurado: cada pedido conserva el cuidado artesanal y llega con una experiencia organizada y cercana.",
    ],
  },
  cta: {
    title: "Cuéntanos tu historia",
    body: "Comparte tus ideas, referencias o elige productos de nuestro catálogo, y te respondemos por WhatsApp.",
    button: "Escríbenos por WhatsApp",
  },
};
