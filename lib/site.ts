export const site = {
  name: "Best Food Mirande",
  url: "https://www.bestfoodkebab.com",
  order: "https://restaurant.lcdigitale.fr/bestfoodkebab-com?src=link",
  phone: "09 56 65 74 05",
  tel: "tel:+33956657405",
  email: "contact@bestfood.fr",
  address: "28 Rue Victor Hugo, 32300 Mirande",
  maps: "https://www.google.com/maps/search/?api=1&query=28+Rue+Victor+Hugo+32300+Mirande",
};

export function openStatus(date: Date) {
  const [h, m] = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "Europe/Paris",
  })
    .format(date)
    .split(":")
    .map(Number);
  const t = h * 60 + m;
  if (t >= 660 && t < 870) return "Ouvert · service du midi jusqu'à 14h30";
  if (t >= 1050 && t < 1320) return "Ouvert · service du soir jusqu'à 22h";
  if (t < 660) return "Fermé · ouvre à 11h";
  if (t < 1050) return "Fermé · réouvre à 17h30";
  return "Fermé · ouvre demain à 11h";
}

export const categories = [
  { name: "Burgers", image: "/img/burger/1.png", items: "Cheese, Double Cheese, Chicken, Triple Cheese, Végétarien" },
  { name: "French Tacos", image: "/img/burger/2.png", items: "Poulet, Steak, Merguez, Falafel, Kefta, Cordon Bleu, Kebab, Tenders, Nuggets" },
  { name: "Paninis", image: "/img/burger/3.png", items: "Kebab, Steak, Poulet, Américain, 3 Fromages, Chèvre miel" },
  { name: "Bowls", image: "/img/burger/4.png", items: "Indian, Oriental, Crispy, Chef" },
  { name: "Assiettes", image: "/img/burger/5.png", items: "Kebab, Steak, Kefta, Poulet, Merguez, Falafel, Fish Filet" },
  { name: "Buckets Fried", image: "/img/burger/6.png", items: "Tenders, frites et boisson" },
];

export const offers = [
  { name: "Bowl Oriental", price: "8,90 €", text: "Merguez, kefta, œuf, poivrons cuits, concombre.", image: "/img/burgers/1.webp" },
  { name: "Nos Tex Mex", price: "5,00 €", text: "À commander en ligne ou sur place.", image: "/img/burgers/2.webp" },
];
