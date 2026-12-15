import type { MusicTrack } from "../types/shopify";

// Placeholder tracks shown only while no Shopify store is connected
// (see isShopifyConfigured in src/lib/shopify.ts). The previews are
// synthesized demo loops, not real releases — they're replaced by the
// store's "Music" products once VITE_SHOPIFY_STORE_DOMAIN/TOKEN are set.
const usd = (amount: string) => ({ amount, currencyCode: "USD" });

export const sampleTracks: MusicTrack[] = [
  {
    id: "sample-caribe-nights",
    title: "Caribe Nights",
    version: "Original Mix",
    genre: "Afro House",
    bpm: 124,
    cover: "/assets/irob-playa-1-thumbnail.webp",
    previewUrl: "/assets/shop/previews/caribe-nights.mp3",
    price: usd("1.99"),
    availableForSale: true,
  },
  {
    id: "sample-playa-groove",
    title: "Playa Groove",
    version: "Extended Mix",
    genre: "Deep House",
    bpm: 122,
    cover: "/assets/irob-playa-2-thumbnail.webp",
    previewUrl: "/assets/shop/previews/playa-groove.mp3",
    price: usd("1.99"),
    availableForSale: true,
  },
  {
    id: "sample-moonlight-mirage",
    title: "Moonlight Mirage",
    version: "Club Edit",
    genre: "Melodic House",
    bpm: 120,
    cover: "/assets/Moonlight-Mirage-thumbnail.webp",
    previewUrl: "/assets/shop/previews/moonlight-mirage.mp3",
    price: usd("2.49"),
    availableForSale: true,
  },
  {
    id: "sample-after-hours",
    title: "After Hours",
    version: "Original Mix",
    genre: "Tech House",
    bpm: 126,
    cover: "/assets/Recap-2025-thumbnail.webp",
    previewUrl: "/assets/shop/previews/after-hours.mp3",
    price: usd("1.99"),
    availableForSale: true,
  },
];
