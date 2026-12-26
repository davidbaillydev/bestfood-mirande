import { site } from "@/lib/site";

export default function Infos() {
  return (
    <section id="infos" className="section infos">
      <div className="photo tilt">
        <img src="/img/about/1.webp" alt="Broche de kebab en cuisson" loading="lazy" />
        <span>Naan, kebab & kefta</span>
      </div>
      <div>
        <p className="eyebrow">Nous trouver</p>
        <h2 className="title">
          Au cœur de <em>Mirande</em>
        </h2>
        <dl>
          <div>
            <dt>Adresse</dt>
            <dd>
              {site.address}
              <br />
              <a href={site.maps} target="_blank" rel="noopener noreferrer">
                Itinéraire →
              </a>
            </dd>
          </div>
          <div>
            <dt>Ouvert 7j/7</dt>
            <dd>
              Midi 11h – 14h30
              <br />
              Soir 17h30 – 22h
            </dd>
          </div>
          <div>
            <dt>Téléphone</dt>
            <dd>
              <a href={site.tel} className="big">
                {site.phone}
              </a>
            </dd>
          </div>
          <div>
            <dt>Paiements</dt>
            <dd>CB (Visa, MasterCard, Amex), sans contact, espèces, titres-restaurant (Ticket Restaurant, Chèque Déjeuner, Pluxee).</dd>
          </div>
        </dl>
        <p className="takeaway">Sur place ou à emporter.</p>
      </div>
    </section>
  );
}
