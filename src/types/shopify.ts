export interface ShopifyMoney {
  amount: string;
  currencyCode: string;
}

export interface ShopifyImage {
  url: string;
  altText: string | null;
  width: number | null;
  height: number | null;
}

export interface ShopifyVariant {
  id: string;
  title: string;
  availableForSale: boolean;
  price: ShopifyMoney;
  selectedOptions: { name: string; value: string }[];
}

export interface ShopifyProduct {
  id: string;
  handle: string;
  title: string;
  description: string;
  featuredImage: ShopifyImage | null;
  images: ShopifyImage[];
  priceRange: {
    minVariantPrice: ShopifyMoney;
    maxVariantPrice: ShopifyMoney;
  };
  variants: ShopifyVariant[];
}

export interface ShopifyCartLine {
  id: string;
  quantity: number;
  merchandise: {
    id: string;
    title: string;
    product: { title: string; handle: string };
    image: ShopifyImage | null;
    price: ShopifyMoney;
  };
}

export interface ShopifyCart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: {
    subtotalAmount: ShopifyMoney;
    totalAmount: ShopifyMoney;
  };
  lines: ShopifyCartLine[];
}

// Raw shapes as returned by the Storefront API, before flattening the
// Relay-style `{ nodes: [...] }` connections used by normalizeProduct/normalizeCart.
export interface RawShopifyProduct {
  id: string;
  handle: string;
  title: string;
  description: string;
  featuredImage: ShopifyImage | null;
  images?: { nodes: ShopifyImage[] };
  priceRange: ShopifyProduct["priceRange"];
  variants?: { nodes: ShopifyVariant[] };
}

export interface RawShopifyCart {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: ShopifyCart["cost"];
  lines?: { nodes: ShopifyCartLine[] };
}

// A track sold as a digital download. Built from a Shopify product whose
// product type is "Music"; preview/genre/BPM come from product metafields.
export interface MusicTrack {
  id: string;
  title: string;
  /** e.g. "Original Mix", "Extended Mix", "DJ Mix" */
  version?: string;
  genre?: string;
  bpm?: number;
  cover: string | null;
  /** Short public clip (30–60s). The full file lives only in Shopify. */
  previewUrl: string | null;
  /** Optional promo video; when present, play opens it instead of the audio. */
  previewVideo?: { url: string; poster: string | null } | null;
  price: ShopifyMoney;
  /** Shopify variant to buy; absent for sample tracks. */
  variantId?: string;
  availableForSale: boolean;
}

interface RawMetafield {
  value: string;
  reference?: { url?: string } | null;
}

interface RawVideoSource {
  url: string;
  mimeType: string;
  format: string;
  width: number;
  height: number;
}

interface RawVideoMetafield {
  value: string;
  reference?: {
    sources?: RawVideoSource[];
    previewImage?: { url: string } | null;
  } | null;
}

export interface RawShopifyMusicProduct {
  id: string;
  title: string;
  featuredImage: ShopifyImage | null;
  variants: { nodes: ShopifyVariant[] };
  previewAudio: RawMetafield | null;
  previewVideo: RawVideoMetafield | null;
  genre: RawMetafield | null;
  bpm: RawMetafield | null;
  version: RawMetafield | null;
}
