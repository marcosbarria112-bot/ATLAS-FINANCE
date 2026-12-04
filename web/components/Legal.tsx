export function Legal({ source }: { source?: string }) {
  return (
    <p className="legal">
      Atlas es una herramienta educativa y de información. Nada de lo que ves aquí es asesoramiento financiero ni una
      recomendación de compra o venta. Invertir implica riesgo de pérdida. Rendimientos pasados no garantizan rendimientos
      futuros. Consultá con un asesor matriculado ante la CNV antes de tomar decisiones.
      {source && <> Fuente: {source}.</>}
    </p>
  );
}
