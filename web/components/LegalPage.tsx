import { BORRADOR, LEGAL_VIGENCIA } from "@/lib/legal";

export function LegalPage({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) {
  return (
    <article className="legal-doc">
      <div className="page-head">
        <div>
          <h1 className="page-title">{title}</h1>
          {lead && <p className="page-lead">{lead}</p>}
        </div>
      </div>
      <p className="sub">Vigente desde: {LEGAL_VIGENCIA}</p>
      <div className="notice" style={{ margin: "12px 0 24px" }}>
        <span>{BORRADOR}</span>
      </div>
      <div className="prose legal-prose">{children}</div>
    </article>
  );
}
