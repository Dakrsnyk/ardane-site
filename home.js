// Choix du style : change l'écran de l'iPhone et la couleur de la page, dans les deux langues. Les images se chargent au besoin.
(function () {
  function show(look) {
    document.body.setAttribute("data-look", look);
    document.querySelectorAll(".hero .phone img").forEach(function (im) {
      var on = im.getAttribute("data-is") === look;
      if (on && !im.getAttribute("src")) im.src = im.getAttribute("data-src");
      if (on) { im.hidden = false; void im.offsetWidth; }
      im.classList.toggle("on", on);
      im.setAttribute("aria-hidden", String(!on));
    });
    document.querySelectorAll(".looks input").forEach(function (r) { r.checked = r.value === look; });
  }
  document.querySelectorAll(".looks input").forEach(function (r) {
    r.addEventListener("change", function () { show(r.value); });
  });
  show("burgundy");
})();
