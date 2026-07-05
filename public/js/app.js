const state = {
  lang: localStorage.getItem("blg-lang") || "bg",
  data: null,
  route: "home",
  query: "",
  visible: {
    news: 60,
    events: 60,
    announcements: 60,
  },
};

const PAGE_SIZE = 60;

const ui = {
  bg: {
    phone: "Тел: 073/ 867703",
    hours: "Център за обслужване: Пон - Пет 8:00 - 18:00",
    menu: "Меню",
    navHome: "Начало",
    navServices: "Услуги",
    navNews: "Новини",
    navAnnouncements: "Обяви",
    navEvents: "Събития",
    navMap: "Карта",
    navContacts: "Контакти",
    navAudit: "Одит",
    footerTitle: "Община Благоевград",
    footerAddress: "Благоевград, 2700, пл. \"Георги Измирлиев\" №1",
    sourceSite: "Оригинален сайт",
    accessibility: "Декларация за достъпност",
    heroTitle: "Благоевград днес",
    heroLead: "Официална информация, услуги, новини и контакти в по-ясна двуезична структура.",
    search: "Търсене...",
    searchAction: "Търси",
    servicesTitle: "Електронни административни услуги",
    quickTitle: "Основни функции и връзки",
    factsTitle: "Информация за града",
    newsTitle: "Последни новини",
    eventsTitle: "Предстоящи събития",
    announcementsTitle: "Обяви и съобщения",
    navigationTitle: "Карта на съдържанието",
    contactsTitle: "Контакти и структура",
    auditTitle: "Одит и подобрения",
    original: "Оригинал",
    read: "Детайли",
    source: "Източник",
    recordsShown: "Показани записи",
    totalReported: "Общо в оригиналния сайт",
    shownNow: "Показани",
    fromFound: "от намерени",
    showMore: "Покажи още",
    englishNotice: "Официален пълен английски превод на всички архивни записи не е наличен в публичните данни. Интерфейсът и основните секции са преведени, а оригиналното българско съдържание е запазено без промяна.",
    noResults: "Няма резултати за това търсене.",
    auditScope: "Одитът е базиран на desktop и mobile снимки от 4 юли 2026 г. и публичните JSON/HTML данни на сайта.",
  },
  en: {
    phone: "Phone: +359 73 867703",
    hours: "Citizen Service Center: Mon - Fri 8:00 - 18:00",
    menu: "Menu",
    navHome: "Home",
    navServices: "Services",
    navNews: "News",
    navAnnouncements: "Notices",
    navEvents: "Events",
    navMap: "Site map",
    navContacts: "Contacts",
    navAudit: "Audit",
    footerTitle: "Municipality of Blagoevgrad",
    footerAddress: "1 Georgi Izmirliev Sq., 2700 Blagoevgrad, Bulgaria",
    sourceSite: "Original site",
    accessibility: "Accessibility statement",
    heroTitle: "Blagoevgrad Today",
    heroLead: "Official information, services, news and contacts in a clearer bilingual structure.",
    search: "Search...",
    searchAction: "Search",
    servicesTitle: "Electronic administrative services",
    quickTitle: "Core functions and links",
    factsTitle: "City information",
    newsTitle: "Latest news",
    eventsTitle: "Upcoming events",
    announcementsTitle: "Notices and announcements",
    navigationTitle: "Content map",
    contactsTitle: "Contacts and structure",
    auditTitle: "Audit and improvements",
    original: "Original",
    read: "Details",
    source: "Source",
    recordsShown: "Records shown",
    totalReported: "Reported in original site",
    shownNow: "Shown",
    fromFound: "of found",
    showMore: "Show more",
    englishNotice: "A complete official English translation of every archive record was not present in the public data. The interface and main sections are translated, while original Bulgarian source content is preserved unchanged.",
    noResults: "No results for this search.",
    auditScope: "The audit is based on desktop and mobile screenshots from July 4, 2026 and the public JSON/HTML data of the site.",
  },
};

const menuTranslations = {
  administraciia: "Administration",
  "deinosti-i-uslugi": "Activities and services",
  "obshtinski-suvet": "Municipal Council",
  aktualno: "Updates",
  "obshtestven-posrednik": "Ombudsman",
  struktura: "Structure",
  "administrativni-aktove": "Administrative acts",
  "obshtina-blagoevgrad": "Municipality of Blagoevgrad",
  kontakti: "Contacts",
  novini: "News",
  subitiia: "Events",
  "obiavi-i-suobshteniia": "Notices and announcements",
  ikonomika: "Economy",
  stroitelstvo: "Construction",
  kultura: "Culture",
  sport: "Sport",
  zdraveopazvane: "Healthcare",
  "okolna-sreda": "Environment",
  "administrativni-uslugi": "Administrative services",
  "elektronni-uslugi": "Electronic services",
  biudjet: "Budget",
  turizum: "Tourism",
};

const app = document.querySelector("#app");
const dialog = document.querySelector("#detailDialog");
const dialogContent = document.querySelector("#dialogContent");

function t(key) {
  return ui[state.lang][key] || ui.bg[key] || key;
}

function localize(bg, en) {
  return state.lang === "en" ? en || bg : bg;
}

function menuName(item) {
  if (state.lang === "en" && menuTranslations[item.slug]) return menuTranslations[item.slug];
  return item.name;
}

function asset(key) {
  return state.data.assets[key] || "";
}

function dateText(value) {
  if (!value) return "";
  const locale = state.lang === "en" ? "en-GB" : "bg-BG";
  return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "2-digit" }).format(new Date(value));
}

function stripHtml(value = "") {
  const div = document.createElement("div");
  div.innerHTML = value;
  return div.textContent.replace(/\s+/g, " ").trim();
}

function absoluteUrl(url) {
  if (!url) return "";
  if (url.startsWith("http") || url.startsWith("mailto:") || url.startsWith("tel:")) return url;
  if (url.startsWith("/ckeditor_assets") || url.startsWith("/files")) return `https://blagoevgrad.bg${url}`;
  if (url.startsWith("/")) return `https://blagoevgrad.bg${url}`;
  return url;
}

function originalUrl(type, item) {
  if (type === "news") return `https://blagoevgrad.bg/news/${item.slug}`;
  if (type === "events") return `https://blagoevgrad.bg/events/${item.slug}`;
  if (type === "announcement" || type === "static") return `https://blagoevgrad.bg/static/${item.id}`;
  if (type === "category") return item.url ? absoluteUrl(item.url) : `https://blagoevgrad.bg/category/${item.id}/${item.slug}`;
  return "https://blagoevgrad.bg/";
}

function itemImage(item, fallback = "hero") {
  const first = item?.images?.[0];
  if (first) return `https://admin.blagoevgrad.bg/${first.replace(/^\/+/, "")}`;
  return asset(fallback);
}

function cleanHtml(source = "") {
  const expanded = source
    .replace(/<Gallery>/gi, "<div class=\"gallery-block\">")
    .replace(/<\/Gallery>/gi, "</div>")
    .replace(/<GalleryImage([^>]*)><\/GalleryImage>/gi, "<img$1 />");
  const template = document.createElement("template");
  template.innerHTML = expanded;
  template.content.querySelectorAll("script, style, iframe, object, embed").forEach((node) => node.remove());
  template.content.querySelectorAll("*").forEach((node) => {
    [...node.attributes].forEach((attribute) => {
      if (attribute.name.startsWith("on")) node.removeAttribute(attribute.name);
    });
    if (node.hasAttribute("href")) {
      node.setAttribute("href", absoluteUrl(node.getAttribute("href")));
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noreferrer");
    }
    if (node.hasAttribute("src")) node.setAttribute("src", absoluteUrl(node.getAttribute("src")));
  });
  return template.innerHTML;
}

function externalLink(url, label, primary = false) {
  return `<a class="link-button ${primary ? "primary" : ""}" href="${url}" target="_blank" rel="noreferrer">${label}</a>`;
}

function card(item, type) {
  const date = item.publish_date || item.created_at || item.date_from || item.active_date;
  const excerpt = stripHtml(item.content || "").slice(0, 180);
  return `
    <article class="card">
      <div class="card-media"><img src="${itemImage(item)}" alt=""></div>
      <div class="card-body">
        <div class="meta">${dateText(date)}</div>
        <h3>${item.title || item.name}</h3>
        ${excerpt ? `<p>${excerpt}${excerpt.length >= 180 ? "..." : ""}</p>` : ""}
        <div class="card-actions">
          <button class="action-button primary" type="button" data-detail="${type}:${item.id}">${t("read")}</button>
          ${externalLink(originalUrl(type, item), t("original"))}
        </div>
      </div>
    </article>`;
}

function statLine(meta, shown) {
  if (!meta?.count) return "";
  return `<p class="meta">${t("recordsShown")}: ${shown} · ${t("totalReported")}: ${meta.count}</p>`;
}

function sectionHeader(title, body = "") {
  return `<div class="section-header"><div><h2>${title}</h2>${body ? `<p>${body}</p>` : ""}</div></div>`;
}

function renderHome() {
  const { home, links, content } = state.data;
  return `
    <section class="hero">
      <div class="hero-media">
        <img src="${asset("hero")}" alt="Благоевград от въздуха">
        <div class="hero-title">
          <h1>${t("heroTitle")}</h1>
          <p>${t("heroLead")}</p>
        </div>
      </div>
      <div class="hero-panel">
        <h2>${t("servicesTitle")}</h2>
        ${searchBox("heroSearch")}
        <div class="service-list">
          ${links.electronicServices.slice(0, 5).map((link) => serviceLink(link)).join("")}
        </div>
      </div>
    </section>
    <section class="section alt">
      ${sectionHeader(t("quickTitle"))}
      <div class="grid four">
        ${links.quickLinks.map((link) => quickLink(link)).join("")}
      </div>
    </section>
    <section class="section">
      ${sectionHeader(t("factsTitle"))}
      <div class="facts">
        ${home.cityFacts.map((fact) => `<div class="fact"><strong>${fact.value}</strong><span>${localize(fact.labelBg, fact.labelEn)}</span></div>`).join("")}
      </div>
    </section>
    <section class="section alt">
      ${sectionHeader(t("newsTitle"), statLine(content.news.meta, content.news.items.length))}
      <div class="grid">${content.news.items.slice(0, 6).map((item) => card(item, "news")).join("")}</div>
    </section>
    <section class="section">
      ${sectionHeader(t("announcementsTitle"), statLine(content.announcements.meta, content.announcements.items.length))}
      <div class="grid">${content.announcements.items.slice(0, 6).map((item) => card(item, "announcement")).join("")}</div>
    </section>`;
}

function searchBox(id = "searchInput") {
  return `
    <form class="search-row" data-search-form>
      <input id="${id}" type="search" value="${state.query}" placeholder="${t("search")}" aria-label="${t("search")}">
      <button type="submit" aria-label="${t("searchAction")}">⌕</button>
    </form>`;
}

function serviceLink(link) {
  return `<a class="service-link" href="${link.url}" target="_blank" rel="noreferrer"><span>${localize(link.bg, link.en)}</span><strong>›</strong></a>`;
}

function quickLink(link) {
  const image = link.asset ? `<img src="${asset(link.asset)}" alt="">` : `<div></div>`;
  return `<a class="card quick-card" href="${link.url}" target="_blank" rel="noreferrer">${image}<span>${localize(link.bg, link.en)}</span></a>`;
}

function renderServices() {
  return `
    <section class="section alt">
      ${sectionHeader(t("servicesTitle"))}
      <div class="grid two">${state.data.links.electronicServices.map((link) => `<div class="card compact"><div class="card-body"><h3>${localize(link.bg, link.en)}</h3>${externalLink(link.url, t("original"), true)}</div></div>`).join("")}</div>
    </section>
    <section class="section">
      ${sectionHeader(t("quickTitle"))}
      <div class="grid">${state.data.links.quickLinks.map(quickLink).join("")}</div>
    </section>`;
}

function renderList(type) {
  const config = {
    news: { title: t("newsTitle"), data: state.data.content.news, itemType: "news" },
    events: { title: t("eventsTitle"), data: state.data.content.events, itemType: "events" },
    announcements: { title: t("announcementsTitle"), data: state.data.content.announcements, itemType: "announcement" },
  }[type];
  const items = filterItems(config.data.items, state.query);
  const visibleCount = state.visible[type] || PAGE_SIZE;
  const visibleItems = items.slice(0, visibleCount);
  const progress = `<p class="meta">${t("shownNow")}: ${visibleItems.length} ${t("fromFound")} ${items.length}</p>`;
  return `
    <section class="section alt">
      ${sectionHeader(config.title, `${statLine(config.data.meta, config.data.items.length)}${state.lang === "en" ? `<div class="notice">${t("englishNotice")}</div>` : ""}`)}
      ${filterBar()}
      ${items.length ? `${progress}<div class="grid">${visibleItems.map((item) => card(item, config.itemType)).join("")}</div>` : `<p>${t("noResults")}</p>`}
      ${visibleItems.length < items.length ? `<button class="action-button primary load-more" type="button" data-load-more="${type}">${t("showMore")}</button>` : ""}
    </section>`;
}

function filterBar() {
  return `
    <form class="filterbar" data-search-form>
      <input type="search" value="${state.query}" placeholder="${t("search")}" aria-label="${t("search")}">
      <button class="action-button primary" type="submit">${t("searchAction")}</button>
    </form>`;
}

function filterItems(items, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) return items;
  return items.filter((item) => `${item.title || item.name || ""} ${stripHtml(item.content || "")}`.toLowerCase().includes(needle));
}

function renderNavigation() {
  const items = state.data.navigation.flat.filter((item) => {
    if (!state.query) return true;
    return `${item.name} ${item.slug}`.toLowerCase().includes(state.query.toLowerCase());
  });
  return `
    <section class="section alt">
      ${sectionHeader(t("navigationTitle"), state.lang === "en" ? t("englishNotice") : "")}
      ${filterBar()}
      <div class="tree">
        ${items.map((item) => `
          <div class="tree-item" data-depth="${Math.min(item.depth, 5)}">
            <span>${menuName(item)}</span>
            ${externalLink(originalUrl("category", item), t("original"))}
          </div>`).join("")}
      </div>
    </section>`;
}

function renderContacts() {
  const contact = state.data.contact;
  return `
    <section class="section alt">
      ${sectionHeader(t("contactsTitle"))}
      <div class="contacts-layout">
        <article class="card contact-card">
          <h3>${localize(contact.nameBg, contact.nameEn)}</h3>
          <p>${localize(contact.addressBg, contact.addressEn)}</p>
          <p><strong>${contact.phone}</strong><br><a href="mailto:${contact.email}">${contact.email}</a></p>
          <p>${localize(contact.serviceHoursBg, contact.serviceHoursEn)}</p>
          <p>${localize(contact.adminHoursBg, contact.adminHoursEn)}</p>
          <p>${contact.emergencyPhones.join(" · ")}</p>
        </article>
        <article class="card contact-card contact-tree">
          <h3>${state.lang === "en" ? "Administrative structure" : "Административна структура"}</h3>
          <div class="tree">
            ${state.data.content.contactsRegistry.map((item) => contactNode(item, 0)).join("")}
          </div>
        </article>
      </div>
    </section>
    <section class="section">
      ${sectionHeader(state.lang === "en" ? "Useful official links" : "Полезни официални връзки")}
      <div class="grid">${state.data.links.officialUseful.map((link) => `<div class="card compact"><div class="card-body"><h3>${localize(link.bg, link.en)}</h3>${externalLink(link.url, t("original"), true)}</div></div>`).join("")}</div>
    </section>`;
}

function contactNode(item, depth) {
  const children = (item.children || []).map((child) => contactNode(child, Math.min(depth + 1, 5))).join("");
  const contacts = (item.contacts || []).map((contact) => {
    const bits = [contact.name, contact.position, contact.phone, contact.email].filter(Boolean).join(" · ");
    return bits ? `<small>${bits}</small>` : "";
  }).join("");
  return `<div class="tree-item" data-depth="${depth}"><span>${item.name}${contacts}</span></div>${children}`;
}

function renderAudit() {
  const issues = state.lang === "en"
    ? [
        ["Functional", "The current notices route shows stale 2023 items while the home page exposes fresh 2026 notices."],
        ["Visual", "The first screen combines video, service panel, cookie banner and floating notification, which competes with the primary task."],
        ["Responsive", "Internal pages can show horizontal scrolling on desktop, visible on the news screenshot."],
        ["Accessibility", "Several image/icon-only controls need clearer text alternatives, focus states and keyboard paths."],
        ["Technology", "Next.js data routes are public and useful, but content is split across page JSON, HTML and category routes; a documented export flow would make archiving safer."],
      ]
    : [
        ["Функционално", "Маршрутът за обяви показва стари записи от 2023 г., докато началната страница връща актуални обяви от 2026 г."],
        ["Визуално", "Първият екран събира видео, панел за услуги, cookie лента и плаващ бутон, които се конкурират за внимание."],
        ["Responsive", "При вътрешни страници се появява хоризонтален scroll на desktop, видим в кадъра на новините."],
        ["Достъпност", "Част от иконните/медийните контроли имат нужда от по-ясни алтернативни текстове, focus състояния и клавиатурни пътеки."],
        ["Технологично", "Публичните Next.js data маршрути са полезни, но съдържанието е разпиляно между JSON, HTML и category маршрути; документиран export поток би улеснил архивирането."],
      ];
  const wins = state.lang === "en"
    ? ["Visible phone and working hours", "Strong official service links", "Useful public data routes", "Recognizable municipal identity"]
    : ["Видими телефон и работно време", "Силни официални връзки към услуги", "Полезни публични data маршрути", "Разпознаваема общинска идентичност"];
  return `
    <section class="section alt">
      ${sectionHeader(t("auditTitle"), t("auditScope"))}
      <div class="grid two">
        <article class="card"><div class="card-body"><h3>${state.lang === "en" ? "Strengths" : "Силни страни"}</h3><ul>${wins.map((item) => `<li>${item}</li>`).join("")}</ul></div></article>
        <article class="card"><div class="card-body"><h3>${state.lang === "en" ? "Evidence" : "Доказателства"}</h3><p>audit/screenshots/03-home-desktop-viewport.png<br>audit/screenshots/04-news-desktop-viewport.png<br>audit/screenshots/05-contacts-registry-desktop-viewport.png<br>audit/screenshots/06-home-mobile-viewport.png</p></div></article>
      </div>
      <div class="grid">
        ${issues.map(([title, body]) => `<article class="card"><div class="card-body"><h3>${title}</h3><p>${body}</p></div></article>`).join("")}
      </div>
    </section>`;
}

function routeTemplate() {
  if (state.route === "services") return renderServices();
  if (["news", "events", "announcements"].includes(state.route)) return renderList(state.route);
  if (state.route === "navigation") return renderNavigation();
  if (state.route === "contacts") return renderContacts();
  if (state.route === "audit") return renderAudit();
  return renderHome();
}

function render() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  document.querySelectorAll("[data-lang]").forEach((node) => node.classList.toggle("active", node.dataset.lang === state.lang));
  document.querySelectorAll("[data-route]").forEach((node) => node.classList.toggle("active", node.dataset.route === state.route));
  app.innerHTML = routeTemplate();
  bindDynamicEvents();
}

function bindDynamicEvents() {
  document.querySelectorAll("[data-search-form]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = form.querySelector("input");
      state.query = input.value;
      if (state.route === "home") state.route = "navigation";
      if (state.visible[state.route]) state.visible[state.route] = PAGE_SIZE;
      render();
    });
  });
  document.querySelectorAll("[data-load-more]").forEach((button) => {
    button.addEventListener("click", () => {
      const type = button.dataset.loadMore;
      state.visible[type] = (state.visible[type] || PAGE_SIZE) + PAGE_SIZE;
      render();
    });
  });
  document.querySelectorAll("[data-detail]").forEach((button) => {
    button.addEventListener("click", () => showDetail(button.dataset.detail));
  });
}

function findById(type, id) {
  const pools = {
    news: state.data.content.news.items,
    events: state.data.content.events.items,
    announcement: state.data.content.announcements.items,
  };
  return pools[type]?.find((item) => String(item.id) === String(id));
}

function showDetail(reference) {
  const [type, id] = reference.split(":");
  const item = findById(type, id);
  if (!item) return;
  const date = item.publish_date || item.created_at || item.date_from || item.active_date;
  dialogContent.innerHTML = `
    <h2>${item.title}</h2>
    <p class="meta">${dateText(date)} · ${externalLink(originalUrl(type, item), t("source"), true)}</p>
    ${state.lang === "en" ? `<div class="notice">${t("englishNotice")}</div>` : ""}
    <div class="content-html">${cleanHtml(item.content || "")}</div>`;
  dialog.showModal();
}

document.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

document.querySelectorAll("[data-lang]").forEach((button) => {
  button.addEventListener("click", () => {
    state.lang = button.dataset.lang;
    localStorage.setItem("blg-lang", state.lang);
    render();
  });
});

document.querySelectorAll("[data-route]").forEach((button) => {
  button.addEventListener("click", () => {
    state.route = button.dataset.route;
    state.query = "";
    if (state.visible[state.route]) state.visible[state.route] = PAGE_SIZE;
    document.querySelector("#primaryNav").classList.remove("open");
    document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false");
    render();
  });
});

document.querySelector(".menu-toggle").addEventListener("click", (event) => {
  const nav = document.querySelector("#primaryNav");
  const isOpen = nav.classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded", String(isOpen));
});

async function init() {
  app.innerHTML = `<div class="loading">${state.lang === "en" ? "Loading..." : "Зареждане..."}</div>`;
  const response = await fetch("public/data/site-data.json");
  state.data = await response.json();
  render();
}

init().catch((error) => {
  app.innerHTML = `<div class="loading">Data loading failed: ${error.message}</div>`;
});
