# Best Food Mirande

Site Next.js (export statique) avec burger 3D (three.js), publié sur Cloudflare.

```sh
npm install
npm run dev
```

## Publication Cloudflare

Au choix :

- **GitHub Actions** : créer un token « Edit Cloudflare Workers », l'ajouter en secret `CLOUDFLARE_API_TOKEN`
  du repo, puis lancer le workflow « Publier sur Cloudflare » (il tourne aussi à chaque push sur `main`).
- **Ou** Workers & Pages → Create → Import a repository, build `npm run build`, deploy `npx wrangler deploy`.

Puis Settings → Domains & Routes → ajouter `www.bestfoodkebab.com`.

- Horaires, carte, offres et lien de commande : `lib/site.ts` (horaires aussi dans `components/Infos.tsx`)
- Burger 3D : `components/burger/`
- Ancien site : branche `ancien-site`
