/* El enlace original sigue funcionando si no hay soporte para dialog. */
const vistaMaqueta = document.getElementById("vista-maqueta");
if (vistaMaqueta && typeof vistaMaqueta.showModal === "function") {
  const imagen = vistaMaqueta.querySelector("img");
  const detalle = document.getElementById("detalle-maqueta");
  const zoom = document.getElementById("zoom-maqueta");
  const cerrar = document.getElementById("cerrar-maqueta");
  for (const enlace of document.querySelectorAll(".ver-maqueta")) {
    enlace.setAttribute("aria-haspopup", "dialog");
    enlace.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      if (!imagen.hasAttribute("src")) imagen.src = enlace.href;
      vistaMaqueta.showModal();
    });
  }
  function ampliar(activo) {
    vistaMaqueta.classList.toggle("acercada", activo);
    zoom.textContent = activo ? "Ver entera" : "Acercar";
    detalle.scrollLeft = activo ? (detalle.scrollWidth - detalle.clientWidth) / 2 : 0;
    detalle.scrollTop = 0;
  }
  zoom.addEventListener("click", () => ampliar(!vistaMaqueta.classList.contains("acercada")));
  cerrar.addEventListener("click", () => vistaMaqueta.close());
  vistaMaqueta.addEventListener("close", () => ampliar(false));
  vistaMaqueta.addEventListener("click", event => {
    if (event.target === vistaMaqueta) vistaMaqueta.close();
  });
}
