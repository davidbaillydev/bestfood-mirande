import { site } from "@/lib/site";

export default function Finale() {
  return (
    <footer className="finale">
      <h2 className="title">
        Une faim <em>de loup&nbsp;?</em>
      </h2>
      <a href={site.order} className="cta">
        Commander en ligne
      </a>
      <div className="legal-line">
        <span>© 2026 {site.name}</span>
        <a href={site.tel}>{site.phone}</a>
        <a href={`mailto:${site.email}`}>{site.email}</a>
        <span>Site propulsé par LC Digitale · Burger 3D d&apos;illustration</span>
      </div>
    </footer>
  );
}
