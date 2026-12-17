import { Box, Button, HStack, IconButton, Stack, Text } from "@chakra-ui/react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FaDownload, FaTimes } from "react-icons/fa";

import type { MusicTrack } from "../../types/shopify";

interface VideoPreviewModalProps {
  track: MusicTrack;
  price: string;
  buying: boolean;
  onBuy: () => void;
  onClose: () => void;
}

const VideoPreviewModal = ({
  track,
  price,
  buying,
  onBuy,
  onClose,
}: VideoPreviewModalProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const video = track.previewVideo;

  // Escape closes, the page behind stops scrolling, and focus returns to
  // the play button that opened the dialog.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [onClose]);

  // The dialog opens from a click, so browsers allow playback with sound.
  useEffect(() => {
    void videoRef.current?.play().catch(() => undefined);
  }, []);

  if (!video) return null;

  return createPortal(
    <Box
      position="fixed"
      inset={0}
      zIndex={1500}
      bg="rgba(0,0,0,0.82)"
      backdropFilter="blur(6px)"
      display="flex"
      alignItems="center"
      justifyContent="center"
      p={{ base: 3, md: 6 }}
      onClick={onClose}
    >
      <Stack
        role="dialog"
        aria-modal="true"
        aria-label={`Video preview of ${track.title}`}
        gap={3}
        w="min(100%, calc((100dvh - 120px) * 9 / 16))"
        minW="240px"
        onClick={(e) => e.stopPropagation()}
      >
        <Box
          position="relative"
          borderRadius="18px"
          overflow="hidden"
          bg="black"
          border="1px solid rgba(255,255,255,0.12)"
          boxShadow="0 24px 60px rgba(0,0,0,0.6)"
          aspectRatio="9 / 16"
        >
          <video
            ref={videoRef}
            src={video.url}
            poster={video.poster ?? track.cover ?? undefined}
            controls
            playsInline
            preload="auto"
            controlsList="nodownload"
            onContextMenu={(e) => e.preventDefault()}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
          <IconButton
            ref={closeRef}
            aria-label="Close video"
            position="absolute"
            top={2}
            right={2}
            size="sm"
            borderRadius="full"
            bg="rgba(0,0,0,0.55)"
            color="white"
            _hover={{ bg: "rgba(0,0,0,0.8)" }}
            onClick={onClose}
          >
            <FaTimes />
          </IconButton>
        </Box>

        <HStack
          justify="space-between"
          gap={3}
          px={4}
          py={3}
          borderRadius="16px"
          bg="#0b1420"
          border="1px solid rgba(255,255,255,0.10)"
        >
          <Stack gap={0} minW={0}>
            <Text
              color="white"
              fontWeight="bold"
              fontSize="sm"
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
            >
              {track.title}
            </Text>
            {track.version && (
              <Text color="#66d9ff" fontSize="xs" fontWeight="semibold">
                {track.version}
              </Text>
            )}
          </Stack>
          <Button
            size="sm"
            gap={2}
            px={4}
            flexShrink={0}
            borderRadius="full"
            bg="#00aaff"
            color="white"
            _hover={{ bg: "#008ecc" }}
            loading={buying}
            disabled={!track.availableForSale}
            onClick={onBuy}
          >
            <FaDownload />
            {track.availableForSale ? `Buy · ${price}` : "Unavailable"}
          </Button>
        </HStack>
      </Stack>
    </Box>,
    document.body
  );
};

export default VideoPreviewModal;
