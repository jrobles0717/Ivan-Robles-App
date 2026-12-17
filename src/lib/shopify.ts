import type {
  MusicTrack,
  RawShopifyCart,
  RawShopifyMusicProduct,
  RawShopifyProduct,
  ShopifyCart,
  ShopifyProduct,
} from "../types/shopify";

/** Products with this product type are listed as music, not merch. */
export const MUSIC_PRODUCT_TYPE = "Music";

const STORE_DOMAIN = import.meta.env.VITE_SHOPIFY_STORE_DOMAIN || "";
const STOREFRONT_TOKEN = import.meta.env.VITE_SHOPIFY_STOREFRONT_TOKEN || "";
const API_VERSION = import.meta.env.VITE_SHOPIFY_API_VERSION || "2026-04";

export const isShopifyConfigured = () =>
  Boolean(STORE_DOMAIN && STOREFRONT_TOKEN);

interface GraphQLResponse<T> {
  data?: T;
  errors?: { message: string }[];
}

async function shopifyFetch<T>(
  query: string,
  variables?: Record<string, unknown>
): Promise<T> {
  if (!isShopifyConfigured()) {
    throw new Error("Shopify is not configured — missing store domain or token.");
  }

  const res = await fetch(
    `https://${STORE_DOMAIN}/api/${API_VERSION}/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": STOREFRONT_TOKEN,
      },
      body: JSON.stringify({ query, variables }),
    }
  );

  if (!res.ok) {
    throw new Error(`Shopify Storefront API error: ${res.status}`);
  }

  const json: GraphQLResponse<T> = await res.json();

  if (json.errors?.length) {
    throw new Error(json.errors.map((e) => e.message).join("; "));
  }

  if (!json.data) {
    throw new Error("Shopify Storefront API returned no data.");
  }

  return json.data;
}

const PRODUCT_FIELDS = /* GraphQL */ `
  id
  handle
  title
  description
  featuredImage {
    # Merch cards are ~300px wide; 900px covers 3x screens.
    url(transform: { maxWidth: 900 })
    altText
    width
    height
  }
  images(first: 6) {
    nodes {
      url
      altText
      width
      height
    }
  }
  priceRange {
    minVariantPrice { amount currencyCode }
    maxVariantPrice { amount currencyCode }
  }
  variants(first: 25) {
    nodes {
      id
      title
      availableForSale
      price { amount currencyCode }
      selectedOptions { name value }
    }
  }
`;

function normalizeProduct(node: RawShopifyProduct): ShopifyProduct {
  return {
    id: node.id,
    handle: node.handle,
    title: node.title,
    description: node.description,
    featuredImage: node.featuredImage,
    images: node.images?.nodes ?? [],
    priceRange: node.priceRange,
    variants: node.variants?.nodes ?? [],
  };
}

/** Merch catalog — every product except music downloads. */
export async function getProducts(first = 20): Promise<ShopifyProduct[]> {
  const query = /* GraphQL */ `
    query Products($first: Int!, $query: String) {
      products(first: $first, query: $query) {
        nodes {
          ${PRODUCT_FIELDS}
        }
      }
    }
  `;

  const data = await shopifyFetch<{ products: { nodes: RawShopifyProduct[] } }>(query, {
    first,
    query: `-product_type:${MUSIC_PRODUCT_TYPE}`,
  });

  return data.products.nodes.map(normalizeProduct);
}

export async function getProductByHandle(
  handle: string
): Promise<ShopifyProduct | null> {
  const query = /* GraphQL */ `
    query Product($handle: String!) {
      product(handle: $handle) {
        ${PRODUCT_FIELDS}
      }
    }
  `;

  const data = await shopifyFetch<{ product: RawShopifyProduct | null }>(query, {
    handle,
  });

  return data.product ? normalizeProduct(data.product) : null;
}

const CART_FIELDS = /* GraphQL */ `
  id
  checkoutUrl
  totalQuantity
  cost {
    subtotalAmount { amount currencyCode }
    totalAmount { amount currencyCode }
  }
  lines(first: 50) {
    nodes {
      id
      quantity
      merchandise {
        ... on ProductVariant {
          id
          title
          product { title handle }
          image { url altText width height }
          price { amount currencyCode }
        }
      }
    }
  }
`;

function normalizeCart(node: RawShopifyCart): ShopifyCart {
  return {
    id: node.id,
    checkoutUrl: node.checkoutUrl,
    totalQuantity: node.totalQuantity,
    cost: node.cost,
    lines: node.lines?.nodes ?? [],
  };
}

export interface CartLineInput {
  merchandiseId: string;
  quantity: number;
}

export async function createCart(lines: CartLineInput[]): Promise<ShopifyCart> {
  const query = /* GraphQL */ `
    mutation CartCreate($lines: [CartLineInput!]!) {
      cartCreate(input: { lines: $lines }) {
        cart {
          ${CART_FIELDS}
        }
        userErrors { message }
      }
    }
  `;

  const data = await shopifyFetch<{
    cartCreate: { cart: RawShopifyCart; userErrors: { message: string }[] };
  }>(query, { lines });

  if (data.cartCreate.userErrors.length) {
    throw new Error(data.cartCreate.userErrors.map((e) => e.message).join("; "));
  }

  return normalizeCart(data.cartCreate.cart);
}

export async function addCartLine(
  cartId: string,
  merchandiseId: string,
  quantity = 1
): Promise<ShopifyCart> {
  const query = /* GraphQL */ `
    mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart {
          ${CART_FIELDS}
        }
        userErrors { message }
      }
    }
  `;

  const data = await shopifyFetch<{
    cartLinesAdd: { cart: RawShopifyCart; userErrors: { message: string }[] };
  }>(query, { cartId, lines: [{ merchandiseId, quantity }] });

  if (data.cartLinesAdd.userErrors.length) {
    throw new Error(
      data.cartLinesAdd.userErrors.map((e) => e.message).join("; ")
    );
  }

  return normalizeCart(data.cartLinesAdd.cart);
}

export async function updateCartLine(
  cartId: string,
  lineId: string,
  quantity: number
): Promise<ShopifyCart> {
  const query = /* GraphQL */ `
    mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
      cartLinesUpdate(cartId: $cartId, lines: $lines) {
        cart {
          ${CART_FIELDS}
        }
        userErrors { message }
      }
    }
  `;

  const data = await shopifyFetch<{
    cartLinesUpdate: { cart: RawShopifyCart; userErrors: { message: string }[] };
  }>(query, { cartId, lines: [{ id: lineId, quantity }] });

  if (data.cartLinesUpdate.userErrors.length) {
    throw new Error(
      data.cartLinesUpdate.userErrors.map((e) => e.message).join("; ")
    );
  }

  return normalizeCart(data.cartLinesUpdate.cart);
}

export async function removeCartLine(
  cartId: string,
  lineId: string
): Promise<ShopifyCart> {
  const query = /* GraphQL */ `
    mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
        cart {
          ${CART_FIELDS}
        }
        userErrors { message }
      }
    }
  `;

  const data = await shopifyFetch<{
    cartLinesRemove: { cart: RawShopifyCart; userErrors: { message: string }[] };
  }>(query, { cartId, lineIds: [lineId] });

  if (data.cartLinesRemove.userErrors.length) {
    throw new Error(
      data.cartLinesRemove.userErrors.map((e) => e.message).join("; ")
    );
  }

  return normalizeCart(data.cartLinesRemove.cart);
}

export async function getCart(cartId: string): Promise<ShopifyCart | null> {
  const query = /* GraphQL */ `
    query Cart($cartId: ID!) {
      cart(id: $cartId) {
        ${CART_FIELDS}
      }
    }
  `;

  const data = await shopifyFetch<{ cart: RawShopifyCart | null }>(query, {
    cartId,
  });

  return data.cart ? normalizeCart(data.cart) : null;
}

// Metafields (namespace "custom") the store sets on each music product.
// They must have Storefront access enabled in Shopify admin.
//   preview_audio — File (or URL) with a 30–60s clip
//   genre         — single line text, e.g. "Afro House"
//   bpm           — integer
//   version       — single line text, e.g. "Extended Mix"
const MUSIC_FIELDS = /* GraphQL */ `
  id
  title
  # Covers show at 56–64px; ask Shopify's CDN for a small square instead
  # of the full upload (often 3000×3000, several MB).
  featuredImage {
    url(transform: { maxWidth: 256, maxHeight: 256, crop: CENTER })
    altText
    width
    height
  }
  variants(first: 1) {
    nodes {
      id
      title
      availableForSale
      price { amount currencyCode }
      selectedOptions { name value }
    }
  }
  previewAudio: metafield(namespace: "custom", key: "preview_audio") {
    value
    reference {
      ... on GenericFile { url }
    }
  }
  previewVideo: metafield(namespace: "custom", key: "preview_video") {
    value
    reference {
      ... on Video {
        sources { url mimeType format width height }
        previewImage { url(transform: { maxWidth: 720 }) }
      }
    }
  }
  genre: metafield(namespace: "custom", key: "genre") { value }
  bpm: metafield(namespace: "custom", key: "bpm") { value }
  version: metafield(namespace: "custom", key: "version") { value }
`;

function normalizeTrack(node: RawShopifyMusicProduct): MusicTrack | null {
  const variant = node.variants.nodes[0];
  if (!variant) return null;

  const preview = node.previewAudio;
  const previewUrl =
    preview?.reference?.url ??
    (preview?.value?.startsWith("http") ? preview.value : null);
  const bpm = Number(node.bpm?.value);

  // Shopify transcodes uploaded videos into several MP4 renditions (plus
  // HLS). Pick the smallest MP4 that is still sharp in a phone-sized
  // player; fall back to the largest one available.
  const mp4s = (node.previewVideo?.reference?.sources ?? [])
    .filter((s) => s.format === "mp4" || s.mimeType === "video/mp4")
    .sort((a, b) => Math.min(a.width, a.height) - Math.min(b.width, b.height));
  const videoSource =
    mp4s.find((s) => Math.min(s.width, s.height) >= 480) ??
    mp4s[mp4s.length - 1];
  const previewVideo = videoSource
    ? {
        url: videoSource.url,
        poster: node.previewVideo?.reference?.previewImage?.url ?? null,
      }
    : null;

  return {
    id: node.id,
    title: node.title,
    version: node.version?.value || undefined,
    genre: node.genre?.value || undefined,
    bpm: Number.isFinite(bpm) && bpm > 0 ? bpm : undefined,
    cover: node.featuredImage?.url ?? null,
    previewUrl,
    previewVideo,
    price: variant.price,
    variantId: variant.id,
    availableForSale: variant.availableForSale,
  };
}

/** Music downloads, newest first. */
export async function getMusicTracks(first = 50): Promise<MusicTrack[]> {
  const query = /* GraphQL */ `
    query MusicTracks($first: Int!, $query: String!) {
      products(first: $first, query: $query, sortKey: CREATED_AT, reverse: true) {
        nodes {
          ${MUSIC_FIELDS}
        }
      }
    }
  `;

  const data = await shopifyFetch<{
    products: { nodes: RawShopifyMusicProduct[] };
  }>(query, { first, query: `product_type:${MUSIC_PRODUCT_TYPE}` });

  return data.products.nodes
    .map(normalizeTrack)
    .filter((t): t is MusicTrack => t !== null);
}

/**
 * One-click purchase: creates a single-line cart and returns Shopify's
 * checkout URL. After paying, Shopify Digital Downloads shows the download
 * link on the order status page and emails it to the buyer.
 */
export async function buyNow(variantId: string): Promise<string> {
  const cart = await createCart([{ merchandiseId: variantId, quantity: 1 }]);
  return cart.checkoutUrl;
}
