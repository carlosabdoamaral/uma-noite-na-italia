/* Consentimento (LGPD) + tracking. Nenhum script de terceiros é carregado antes do "Aceitar".
   Troque os IDs abaixo quando o Carlos fornecer. Enquanto forem placeholders, nada é carregado.

   Modo de uso:
   - Se GTM_ID estiver preenchido, o site carrega SÓ o GTM e envia os eventos via dataLayer
     (configure as tags do GA4 e do Meta Pixel dentro do GTM, acionadas pelos eventos
     view_content, generate_lead e begin_checkout). Isso evita evento duplicado.
   - Se GTM_ID ficar vazio, o site carrega GA4 (gtag) e Meta Pixel direto. */
(function () {
  var CONFIG = {
    GTM_ID: "",    // preencher, ex.: GTM-XXXXXXX
    GA4_ID: "G-S8BBJN928W",
    PIXEL_ID: ""   // preencher, ex.: 123456789012345
  };
  var KEY = "unic_consent_v1";
  function real(id) { return id && id.indexOf("[") !== 0; }
  function getConsent() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function setConsent(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  function price() { return Number(document.body.getAttribute("data-price")) || 0; }
  var loaded = false, queue = [];
  window.dataLayer = window.dataLayer || [];

  function loadScript(src) {
    var s = document.createElement("script"); s.async = true; s.src = src;
    document.head.appendChild(s);
  }

  function loadTrackers() {
    if (loaded) return; loaded = true;
    if (real(CONFIG.GTM_ID)) {
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      loadScript("https://www.googletagmanager.com/gtm.js?id=" + CONFIG.GTM_ID);
    } else {
      if (real(CONFIG.GA4_ID)) {
        window.gtag = function () { window.dataLayer.push(arguments); };
        window.gtag("js", new Date());
        window.gtag("config", CONFIG.GA4_ID, {});
        loadScript("https://www.googletagmanager.com/gtag/js?id=" + CONFIG.GA4_ID);
      }
      if (real(CONFIG.PIXEL_ID)) {
        /* Snippet oficial do Meta Pixel, sem alterações de lógica */
        !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
        n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
        document,"script","https://connect.facebook.net/en_US/fbevents.js");
        window.fbq("init", CONFIG.PIXEL_ID);
        window.fbq("track", "PageView");
      }
    }
    queue.forEach(function (ev) { send(ev[0], ev[1]); }); queue = [];
  }

  /* Mapeia nome do Meta para nome do GA4 */
  var GA_NAMES = { ViewContent: "view_content", Lead: "generate_lead", InitiateCheckout: "begin_checkout" };

  function send(metaName, params) {
    params = params || {};
    var gaName = GA_NAMES[metaName] || metaName;
    if (real(CONFIG.GTM_ID)) {
      window.dataLayer.push({ event: gaName, meta_event: metaName, params: params });
      return;
    }
    if (window.gtag && real(CONFIG.GA4_ID)) window.gtag("event", gaName, params);
    if (window.fbq && real(CONFIG.PIXEL_ID)) window.fbq("track", metaName, params);
  }

  /* API pública: track("ViewContent" | "Lead" | "InitiateCheckout", params) */
  window.track = function (metaName, params) {
    if (getConsent() !== "granted") return;      // sem consentimento, nada sai do navegador
    if (!loaded) { queue.push([metaName, params]); return; }
    send(metaName, params);
  };

  /* Revogação: desliga o GA4 na página e apaga os cookies _ga já gravados */
  function revoke() {
    if (real(CONFIG.GA4_ID)) window["ga-disable-" + CONFIG.GA4_ID] = true;
    if (window.gtag) window.gtag("consent", "update", { analytics_storage: "denied", ad_storage: "denied" });
    var host = location.hostname, parts = host.split("."), doms = ["", host, "." + host];
    if (parts.length > 2) doms.push("." + parts.slice(-2).join("."));
    document.cookie.split(";").forEach(function (ck) {
      var name = ck.split("=")[0].trim();
      if (name === "_ga" || name.indexOf("_ga_") === 0 || name === "_gid") {
        doms.forEach(function (d) {
          document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : "");
        });
      }
    });
  }

  function initBanner() {
    var banner = document.getElementById("cookie-banner");
    if (!banner) return;
    var c = getConsent();
    if (c === "granted") loadTrackers();
    if (!c) banner.hidden = false;
    banner.addEventListener("click", function (e) {
      var t = e.target.closest("[data-consent]"); if (!t) return;
      var v = t.getAttribute("data-consent");
      setConsent(v); banner.hidden = true;
      if (v === "granted") { loadTrackers(); firePageEvents(); }
      else revoke();
    });
    document.querySelectorAll("[data-open-cookies]").forEach(function (b) {
      b.addEventListener("click", function () {
        banner.hidden = false;
        var first = banner.querySelector("button"); if (first) first.focus();
      });
    });
  }

  /* Eventos declarados na página: <body data-event="ViewContent"> */
  var pageFired = false;
  function firePageEvents() {
    if (pageFired) return;
    var ev = document.body.getAttribute("data-event");
    if (ev && getConsent() === "granted") {
      pageFired = true;
      window.track(ev, { content_name: "Uma Noite na Itália em Casa", content_type: "product", currency: "BRL", value: price() });
    }
  }

  function initCheckoutLinks() {
    document.querySelectorAll("[data-checkout]").forEach(function (a) {
      a.addEventListener("click", function () {
        window.track("InitiateCheckout", { content_name: "Uma Noite na Itália em Casa", currency: "BRL", value: price() });
      });
    });
  }

  /* Formulário da isca: dispara Lead e envia para a ferramenta de e-mail */
  function initLeadForm() {
    var form = document.getElementById("lead-form"); if (!form) return;
    form.addEventListener("submit", function (e) {
      if (!form.checkValidity()) return;
      window.track("Lead", { content_name: "Receita grátis: Pão da casa nº 01" });
      var action = form.getAttribute("action") || "";
      if (action.indexOf("[") === 0 || action === "") {
        /* Ferramenta de e-mail ainda não definida: em teste local, vai direto para a página de obrigado */
        e.preventDefault();
        setTimeout(function () { window.location.href = (document.body.getAttribute("data-base") || "") + "/receita-gratis/obrigado/"; }, 300);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initBanner(); initCheckoutLinks(); initLeadForm(); firePageEvents();
    var y = document.getElementById("ano"); if (y) y.textContent = new Date().getFullYear();
  });
})();
