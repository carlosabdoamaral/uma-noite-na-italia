/* Interações do site: cabeçalho, menu, revelação ao rolar, parallax sutil, abas de receitas e mapa.
   Sem dependências e sem rastreamento. Respeita "reduzir movimento". */
(function () {
  var doc = document.documentElement;
  var calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function pronto() {
    cabecalho(); menu(); revelar(); abas(); mapa();
    if (!calmo) parallax();
  }

  /* Cabeçalho fica sólido depois do topo */
  function cabecalho() {
    var h = document.querySelector("[data-header]"); if (!h) return;
    var f = function () { h.classList.toggle("solid", window.scrollY > 40); };
    f(); window.addEventListener("scroll", f, { passive: true });
  }

  /* Menu em tela cheia no celular */
  function menu() {
    var b = document.querySelector("[data-menu-btn]"), m = document.querySelector("[data-menu]");
    if (!b || !m) return;
    function set(open) {
      b.setAttribute("aria-expanded", open); m.classList.toggle("open", open);
      document.body.classList.toggle("menu-aberto", open);
      b.querySelector(".menu-lbl").textContent = open ? "Fechar" : "Menu";
    }
    b.addEventListener("click", function () { set(b.getAttribute("aria-expanded") !== "true"); });
    m.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && m.classList.contains("open")) { set(false); b.focus(); } });
  }

  /* Revelação suave ao entrar na tela */
  function revelar() {
    var els = document.querySelectorAll(".reveal");
    if (calmo || !("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    els.forEach(function (e) { io.observe(e); });
  }

  /* Parallax muito sutil: itens da mesa e fotos. Só em telas largas; lê tudo antes de escrever. */
  function parallax() {
    if (!window.matchMedia("(min-width: 900px)").matches) return;
    var itens = [].slice.call(document.querySelectorAll("[data-depth], [data-parallax]")).map(function (el) {
      return { el: el, f: el.hasAttribute("data-depth") ? -parseFloat(el.getAttribute("data-depth")) * 0.012 : -parseFloat(el.getAttribute("data-parallax")) };
    });
    if (!itens.length) return;
    var pend = false;
    function quadro() {
      pend = false;
      var vh = window.innerHeight;
      var med = itens.map(function (i) { var r = i.el.getBoundingClientRect(); return r.bottom < -100 || r.top > vh + 100 ? null : r.top + r.height / 2 - vh / 2; });
      itens.forEach(function (i, k) { if (med[k] !== null) i.el.style.translate = "0 " + (med[k] * i.f).toFixed(1) + "px"; });
    }
    window.addEventListener("scroll", function () { if (!pend) { pend = true; requestAnimationFrame(quadro); } }, { passive: true });
    requestAnimationFrame(quadro);
  }

  /* Abas acessíveis (setas, Home, End) */
  function abas() {
    document.querySelectorAll("[data-tabs]").forEach(function (box) {
      var tabs = [].slice.call(box.querySelectorAll('[role="tab"]'));
      function ativar(t, foco) {
        tabs.forEach(function (x) {
          var sel = x === t;
          x.setAttribute("aria-selected", sel); x.tabIndex = sel ? 0 : -1;
          document.getElementById(x.getAttribute("aria-controls")).hidden = !sel;
        });
        if (foco) t.focus();
        t.scrollIntoView({ block: "nearest", inline: "nearest", behavior: calmo ? "auto" : "smooth" });
      }
      tabs.forEach(function (t, i) {
        t.addEventListener("click", function () { ativar(t, false); });
        t.addEventListener("keydown", function (e) {
          var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
          if (n === undefined) return;
          e.preventDefault(); ativar(tabs[(n + tabs.length) % tabs.length], true);
        });
      });
    });
  }

  /* Mapa: cidade da lista acende o alfinete correspondente */
  function mapa() {
    var cs = document.querySelectorAll("[data-cidade]"); if (!cs.length) return;
    function marcar(n) {
      document.querySelectorAll("[data-pin]").forEach(function (p) { p.classList.toggle("ativo", p.getAttribute("data-pin") === n); });
      cs.forEach(function (c) { c.classList.toggle("ativo", c.getAttribute("data-cidade") === n); });
    }
    cs.forEach(function (c) {
      var n = c.getAttribute("data-cidade");
      c.addEventListener("mouseenter", function () { marcar(n); });
      c.addEventListener("focus", function () { marcar(n); });
    });
    document.querySelectorAll("[data-pin]").forEach(function (p) {
      p.addEventListener("mouseenter", function () { marcar(p.getAttribute("data-pin")); });
    });
    if ("IntersectionObserver" in window && window.matchMedia("(min-width: 900px)").matches) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (x) { if (x.isIntersecting) marcar(x.target.getAttribute("data-cidade")); });
      }, { rootMargin: "-45% 0px -45% 0px" });
      cs.forEach(function (c) { io.observe(c); });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pronto); else pronto();
})();
