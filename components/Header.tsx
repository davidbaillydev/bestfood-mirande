import { site } from "@/lib/site";

export default function Header() {
  return (
    <header className="header">
      <a href="#top" aria-label={site.name}>
        <img src="/img/logo.webp" alt="" width={219} height={175} />
      </a>
      <nav>
        <a href="#carte">La carte</a>
        <a href="#infos">Nous trouver</a>
      </nav>
      <a href={site.order} className="order">
        Commander
      </a>
    </header>
  );
}
