import {
  Badge,
  Box,
  Button,
  Heading,
  SimpleGrid,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";

import { FaShoppingBag } from "react-icons/fa";
import Seo from "../components/common/Seo";
import MusicSection from "../components/shop/MusicSection";
import { useCart } from "../context/CartContext";
import { sampleProducts, type SampleProduct } from "../data/shopSampleProducts";
import { getProducts, isShopifyConfigured } from "../lib/shopify";
import type { ShopifyProduct, ShopifyVariant } from "../types/shopify";

const money = (amount: string | number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(Number(amount));

const cardStyle = {
  position: "relative" as const,
  display: "flex" as const,
  flexDirection: "column" as const,
  height: "100%",
  borderRadius: "20px",
  overflow: "hidden" as const,
  bg: "rgba(255,255,255,0.05)",
  border: "1px solid rgba(255,255,255,0.10)",
  boxShadow: "0 16px 40px rgba(0,0,0,0.30)",
  transition: "transform 0.25s ease, border-color 0.25s ease",
  _hover: {
    transform: "translateY(-6px)",
    borderColor: "rgba(102, 217, 255, 0.35)",
  },
};

const Ribbon = ({
  label,
  tone = "accent",
}: {
  label: string;
  tone?: "accent" | "muted";
}) => (
  <Box
    position="absolute"
    top="14px"
    left="-34px"
    zIndex={2}
    transform="rotate(-45deg)"
    bg={tone === "accent" ? "#00aaff" : "rgba(20,26,34,0.92)"}
    color={tone === "accent" ? "#04121b" : "gray.400"}
    fontSize="0.62rem"
    fontWeight="800"
    letterSpacing="0.08em"
    textTransform="uppercase"
    px="38px"
    py="3px"
    boxShadow="0 4px 10px rgba(0,0,0,0.35)"
  >
    {label}
  </Box>
);

const SizePicker = ({
  sizes,
  selected,
  onSelect,
}: {
  sizes: string[];
  selected: string;
  onSelect: (size: string) => void;
}) => (
  <Stack direction="row" gap={1.5} flexWrap="wrap">
    {sizes.map((size) => (
      <Box
        key={size}
        as="button"
        onClick={() => onSelect(size)}
        px={2.5}
        py={1.5}
        borderRadius="md"
        fontSize="0.72rem"
        fontWeight="bold"
        border="1px solid"
        borderColor={size === selected ? "#66d9ff" : "rgba(255,255,255,0.18)"}
        color={size === selected ? "#66d9ff" : "gray.400"}
        bg={size === selected ? "rgba(0,170,255,0.14)" : "transparent"}
        transition="all 0.2s ease"
      >
        {size}
      </Box>
    ))}
  </Stack>
);

const CardTitle = ({ children }: { children: string }) => (
  <Heading
    as="h3"
    fontSize="0.92rem"
    fontWeight="extrabold"
    letterSpacing="0.02em"
    textTransform="uppercase"
    color="white"
    lineHeight="1.25"
  >
    {children}
  </Heading>
);

const SampleProductCard = ({ product }: { product: SampleProduct }) => {
  const { addItem } = useCart();
  const [size, setSize] = useState(product.sizes[0]);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem({
      key: `${product.id}-${size}`,
      productId: product.id,
      title: product.title,
      size,
      price: product.price,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <Box {...cardStyle}>
      <Ribbon label="Sample" />

      <Box style={{ aspectRatio: "4 / 5" }} overflow="hidden">
        <img
          src={product.image}
          alt={product.title}
          loading="lazy"
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </Box>

      <Stack gap={2} p={{ base: 3.5, md: 5 }} flex="1">
        <CardTitle>{product.title}</CardTitle>
        <Text color="#66d9ff" fontWeight="bold">
          {money(product.price)}
        </Text>

        <SizePicker sizes={product.sizes} selected={size} onSelect={setSize} />

        <Button
          size="sm"
          mt="auto"
          bg={added ? "#1f8a5f" : "#00aaff"}
          color="white"
          _hover={{ bg: added ? "#1f8a5f" : "#008ecc" }}
          disabled={added}
          onClick={handleAdd}
        >
          {added ? "Added ✓" : "Add to Cart"}
        </Button>
      </Stack>
    </Box>
  );
};

const RealProductCard = ({ product }: { product: ShopifyProduct }) => {
  const { addItem } = useCart();
  const availableVariants = product.variants.filter((v) => v.availableForSale);
  const variants = availableVariants.length ? availableVariants : product.variants;

  const [variant, setVariant] = useState<ShopifyVariant | undefined>(
    variants[0]
  );
  const [added, setAdded] = useState(false);

  if (!variant) return null;

  const sizeOption = variant.selectedOptions.find(
    (opt) => opt.name.toLowerCase() === "size"
  );
  const sizes = Array.from(
    new Set(
      product.variants
        .map(
          (v) =>
            v.selectedOptions.find((o) => o.name.toLowerCase() === "size")
              ?.value
        )
        .filter((v): v is string => Boolean(v))
    )
  );

  const handleSelectSize = (size: string) => {
    const match = product.variants.find((v) =>
      v.selectedOptions.some(
        (o) => o.name.toLowerCase() === "size" && o.value === size
      )
    );
    if (match) setVariant(match);
  };

  const handleAdd = () => {
    addItem({
      key: variant.id,
      productId: product.id,
      title: product.title,
      size: sizeOption?.value ?? variant.title,
      price: Number(variant.price.amount),
      shopifyVariantId: variant.id,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <Box {...cardStyle}>
      {!variant.availableForSale && <Ribbon label="Sold Out" tone="muted" />}

      <Box
        style={{ aspectRatio: "4 / 5" }}
        bg="rgba(255,255,255,0.03)"
        display="flex"
        alignItems="center"
        justifyContent="center"
        overflow="hidden"
      >
        {product.featuredImage ? (
          <img
            src={product.featuredImage.url}
            alt={product.featuredImage.altText ?? product.title}
            loading="lazy"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <FaShoppingBag size={32} color="#66d9ff" />
        )}
      </Box>

      <Stack gap={2} p={{ base: 3.5, md: 5 }} flex="1">
        <CardTitle>{product.title}</CardTitle>
        <Text color="#66d9ff" fontWeight="bold">
          {money(variant.price.amount, variant.price.currencyCode)}
        </Text>

        {sizes.length > 0 && (
          <SizePicker
            sizes={sizes}
            selected={sizeOption?.value ?? ""}
            onSelect={handleSelectSize}
          />
        )}

        <Button
          size="sm"
          mt="auto"
          bg={added ? "#1f8a5f" : "#00aaff"}
          color="white"
          _hover={{ bg: added ? "#1f8a5f" : "#008ecc" }}
          disabled={!variant.availableForSale || added}
          onClick={handleAdd}
        >
          {!variant.availableForSale
            ? "Sold out"
            : added
              ? "Added ✓"
              : "Add to Cart"}
        </Button>
      </Stack>
    </Box>
  );
};

const SkeletonCard = () => (
  <Box borderRadius="20px" overflow="hidden" bg="rgba(255,255,255,0.04)">
    <Box
      className="shop-skeleton"
      style={{ aspectRatio: "4 / 5" }}
      bg="rgba(255,255,255,0.06)"
    />
    <Stack gap={2} p={{ base: 3.5, md: 5 }}>
      <Box className="shop-skeleton" h="14px" w="70%" borderRadius="full" bg="rgba(255,255,255,0.08)" />
      <Box className="shop-skeleton" h="14px" w="35%" borderRadius="full" bg="rgba(255,255,255,0.08)" />
      <Box className="shop-skeleton" h="32px" w="100%" borderRadius="md" bg="rgba(255,255,255,0.06)" />
    </Stack>
  </Box>
);

const Shop = () => {
  const configured = isShopifyConfigured();

  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) return;

    let cancelled = false;

    getProducts()
      .then((result) => {
        if (!cancelled) setProducts(result);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [configured]);

  return (
    <>
      <Seo
        title="Shop | Iván Robles"
        description="Buy Iván Robles music downloads and official merch."
        path="/shop"
      />
      <Box
        as="section"
        position="relative"
        overflow="hidden"
        bg="linear-gradient(180deg, #08111b 0%, #0b1420 45%, #0f1012 100%)"
        color="white"
        py={{ base: 16, md: 20 }}
        px={{ base: 5, md: 8 }}
        minH="70vh"
      >
        <Box maxW="1380px" mx="auto" position="relative" zIndex={1}>
          <Stack gap={4} align="center" textAlign="center" mb={12}>
            <Badge
              px={4}
              py={1.5}
              borderRadius="full"
              bg="rgba(255,255,255,0.06)"
              color="#66d9ff"
              border="1px solid rgba(102, 217, 255, 0.22)"
              fontSize="0.75rem"
              letterSpacing="0.08em"
              textTransform="uppercase"
            >
              Official Store
            </Badge>

            <Heading
              as="h1"
              fontWeight="extrabold"
              lineHeight="1.05"
              fontSize={{ base: "2.7rem", md: "4rem", xl: "4.6rem" }}
              textShadow="2px 4px 18px rgba(0, 0, 0, 0.35)"
            >
              Shop
            </Heading>

            <Box
              height="4px"
              width={{ base: "160px", md: "200px" }}
              borderRadius="full"
              bg="linear-gradient(90deg, #00aaff 0%, #66d9ff 100%)"
            />
          </Stack>

          {!configured && (
            <Box
              maxW="720px"
              mx="auto"
              mb={10}
              borderRadius="16px"
              bg="rgba(0,170,255,0.08)"
              border="1px dashed rgba(102,217,255,0.32)"
              px={5}
              py={3.5}
              textAlign="center"
            >
              <Text color="#66d9ff" fontSize="sm">
                You're viewing sample tracks and products. You can play the
                previews and try the cart — checkout activates once the
                Shopify store is connected.
              </Text>
            </Box>
          )}

          <MusicSection />

          <Box as="section" id="merch">
          <Stack gap={1} mb={6}>
            <Badge
              px={3}
              py={1}
              mb={2}
              w="fit-content"
              borderRadius="full"
              bg="rgba(0,170,255,0.14)"
              color="#66d9ff"
              border="1px solid rgba(102,217,255,0.24)"
              fontSize="0.7rem"
              letterSpacing="0.08em"
              textTransform="uppercase"
            >
              IROB Apparel
            </Badge>
            <Heading as="h2" fontSize={{ base: "2rem", md: "2.6rem" }} fontWeight="extrabold">
              Merch
            </Heading>
          </Stack>

          {configured && loading && (
            <SimpleGrid columns={{ base: 2, lg: 4 }} gap={{ base: 4, md: 6 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </SimpleGrid>
          )}

          {configured && !loading && error && (
            <Box
              maxW="640px"
              mx="auto"
              borderRadius="28px"
              bg="rgba(255,255,255,0.05)"
              border="1px solid rgba(255,255,255,0.10)"
              p={{ base: 8, md: 10 }}
              textAlign="center"
            >
              <Text color="white" fontSize="xl" fontWeight="bold" mb={3}>
                We couldn't load the catalog
              </Text>
              <Text color="gray.400">{error}</Text>
            </Box>
          )}

          {configured && !loading && !error && products.length === 0 && (
            <Box
              maxW="640px"
              mx="auto"
              borderRadius="28px"
              bg="rgba(255,255,255,0.05)"
              border="1px solid rgba(255,255,255,0.10)"
              p={{ base: 8, md: 10 }}
              textAlign="center"
            >
              <Text color="white" fontSize="xl" fontWeight="bold" mb={3}>
                No merch published yet
              </Text>
              <Text color="gray.400">
                New merch is coming soon — stay tuned.
              </Text>
            </Box>
          )}

          {configured && !loading && !error && products.length > 0 && (
            <SimpleGrid columns={{ base: 2, lg: 4 }} gap={{ base: 4, md: 6 }}>
              {products.map((product) => (
                <RealProductCard key={product.id} product={product} />
              ))}
            </SimpleGrid>
          )}

          {!configured && (
            <SimpleGrid columns={{ base: 2, lg: 4 }} gap={{ base: 4, md: 6 }}>
              {sampleProducts.map((product) => (
                <SampleProductCard key={product.id} product={product} />
              ))}
            </SimpleGrid>
          )}
          </Box>
        </Box>
      </Box>
    </>
  );
};

export default Shop;
