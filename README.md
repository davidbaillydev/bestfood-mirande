# Best Food Mirande

Site Next.js (export statique) avec burger 3D (three.js), publié sur Cloudflare.

```sh
npm install
npm run dev
```

## Publication Cloudflare

Workers & Pages → Create → Import a repository → ce repo.
Build : `npm run build` · Deploy : `npx wrangler deploy` (réglages dans `wrangler.jsonc`).
Puis Settings → Domains & Routes → ajouter `www.bestfoodkebab.com`.

- Horaires, carte, offres et lien de commande : `lib/site.ts` (horaires aussi dans `components/Infos.tsx`)
- Burger 3D : `components/burger/`
- Ancien site : branche `ancien-site`
