import {
  Badge,
  Box,
  Button,
  chakra,
  Heading,
  HStack,
  Stack,
  Text,
} from "@chakra-ui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FaDownload, FaMusic, FaPause, FaPlay, FaVideo } from "react-icons/fa";

import { sampleTracks } from "../../data/shopSampleTracks";
import { buyNow, getMusicTracks, isShopifyConfigured } from "../../lib/shopify";
import type { MusicTrack } from "../../types/shopify";
import VideoPreviewModal from "./VideoPreviewModal";

const money = (amount: string, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    Number(amount)
  );

const clock = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

interface PlayerState {
  currentId: string | null;
  playing: boolean;
  time: number;
  duration: number;
}

// One shared <audio> element for the whole list, so starting a preview
// always stops the one that was playing.
const usePreviewPlayer = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [state, setState] = useState<PlayerState>({
    currentId: null,
    playing: false,
    time: 0,
    duration: 0,
  });

  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = "none";
      audio.addEventListener("timeupdate", () =>
        setState((s) => ({ ...s, time: audio.currentTime }))
      );
      audio.addEventListener("loadedmetadata", () =>
        setState((s) => ({ ...s, duration: audio.duration }))
      );
      audio.addEventListener("play", () =>
        setState((s) => ({ ...s, playing: true }))
      );
      audio.addEventListener("pause", () =>
        setState((s) => ({ ...s, playing: false }))
      );
      audio.addEventListener("ended", () =>
        setState((s) => ({ ...s, playing: false, time: 0 }))
      );
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  useEffect(
    () => () => {
      audioRef.current?.pause();
      audioRef.current = null;
    },
    []
  );

  const toggle = useCallback(
    (track: MusicTrack) => {
      if (!track.previewUrl) return;
      const audio = getAudio();

      if (state.currentId === track.id) {
        if (audio.paused) void audio.play();
        else audio.pause();
        return;
      }

      audio.pause();
      audio.src = track.previewUrl;
      setState({ currentId: track.id, playing: false, time: 0, duration: 0 });
      void audio.play().catch(() =>
        setState((s) => ({ ...s, playing: false }))
      );
    },
    [getAudio, state.currentId]
  );

  const seek = useCallback(
    (fraction: number) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration)) return;
      audio.currentTime = fraction * audio.duration;
    },
    []
  );

  const stop = useCallback(() => audioRef.current?.pause(), []);

  return { state, toggle, seek, stop };
};

const EqBars = () => (
  <HStack gap="2px" align="end" h="12px" aria-hidden>
    {[0, 1, 2].map((i) => (
      <Box
        key={i}
        className="eq-bar"
        w="3px"
        h="100%"
        bg="#66d9ff"
        borderRadius="1px"
        style={{ animationDelay: `${i * 0.18}s` }}
      />
    ))}
  </HStack>
);

interface TrackRowProps {
  track: TrackWithIndex;
  isCurrent: boolean;
  playing: boolean;
  time: number;
  duration: number;
  buying: boolean;
  sampleNotice: boolean;
  onToggle: () => void;
  onSeek: (fraction: number) => void;
  onBuy: () => void;
}

type TrackWithIndex = MusicTrack & { index: number };

const TrackRow = ({
  track,
  isCurrent,
  playing,
  time,
  duration,
  buying,
  sampleNotice,
  onToggle,
  onSeek,
  onBuy,
}: TrackRowProps) => {
  const progress = isCurrent && duration > 0 ? time / duration : 0;
  const hasVideo = Boolean(track.previewVideo);
  const canPreview = hasVideo || Boolean(track.previewUrl);
  const meta = [track.genre, track.bpm ? `${track.bpm} BPM` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <Box
      position="relative"
      px={{ base: 3, md: 5 }}
      py={{ base: 3, md: 4 }}
      bg={isCurrent ? "rgba(0,170,255,0.07)" : "transparent"}
      borderBottom="1px solid rgba(255,255,255,0.07)"
      transition="background 0.2s ease"
      _hover={{ bg: isCurrent ? "rgba(0,170,255,0.09)" : "rgba(255,255,255,0.03)" }}
      _last={{ borderBottom: "none" }}
    >
      <HStack gap={{ base: 3, md: 5 }} align="center">
        <Text
          display={{ base: "none", md: "block" }}
          w="22px"
          color="gray.500"
          fontSize="sm"
          fontWeight="bold"
          textAlign="right"
        >
          {track.index + 1}
        </Text>

        {/* Cover + play button */}
        <chakra.button
          type="button"
          onClick={onToggle}
          aria-label={
            hasVideo
              ? `Watch video preview of ${track.title}`
              : isCurrent && playing
                ? `Pause preview of ${track.title}`
                : `Play preview of ${track.title}`
          }
          disabled={!canPreview}
          position="relative"
          flexShrink={0}
          w={{ base: "56px", md: "64px" }}
          h={{ base: "56px", md: "64px" }}
          borderRadius="12px"
          overflow="hidden"
          bg="rgba(255,255,255,0.06)"
          cursor={canPreview ? "pointer" : "default"}
          css={{ "&:hover .play-overlay": { background: "rgba(0,0,0,0.5)" } }}
        >
          {track.cover ? (
            <img
              src={track.cover}
              alt=""
              loading="lazy"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <Box
              w="100%"
              h="100%"
              display="flex"
              alignItems="center"
              justifyContent="center"
              color="#66d9ff"
            >
              <FaMusic />
            </Box>
          )}
          {canPreview && (
            <Box
              className="play-overlay"
              position="absolute"
              inset={0}
              display="flex"
              alignItems="center"
              justifyContent="center"
              bg={isCurrent ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0.30)"}
              color="white"
              transition="background 0.2s ease"
            >
              <Box
                w="32px"
                h="32px"
                borderRadius="full"
                bg="#00aaff"
                display="flex"
                alignItems="center"
                justifyContent="center"
                boxShadow="0 4px 14px rgba(0,170,255,0.45)"
                fontSize="12px"
                pl={isCurrent && playing ? 0 : "2px"}
              >
                {isCurrent && playing ? <FaPause /> : <FaPlay />}
              </Box>
            </Box>
          )}
        </chakra.button>

        {/* Title + meta */}
        <Stack gap={0.5} flex="1" minW={0}>
          <HStack gap={2} minW={0}>
            <Text
              color="white"
              fontWeight="bold"
              fontSize={{ base: "sm", md: "md" }}
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
            >
              {track.title}
            </Text>
            {isCurrent && playing && <EqBars />}
            {hasVideo && (
              <HStack
                gap={1}
                px={1.5}
                py={0.5}
                flexShrink={0}
                borderRadius="full"
                bg="rgba(0,170,255,0.14)"
                color="#66d9ff"
                fontSize="0.6rem"
                fontWeight="bold"
                letterSpacing="0.06em"
                textTransform="uppercase"
              >
                <FaVideo />
                <span>Video</span>
              </HStack>
            )}
          </HStack>
          {track.version && (
            <Text color="#66d9ff" fontSize="xs" fontWeight="semibold">
              {track.version}
            </Text>
          )}
          {meta && (
            <Text color="gray.400" fontSize="xs">
              {meta}
            </Text>
          )}
        </Stack>

        {/* Desktop: progress bar for audio, or a watch button for video */}
        {hasVideo ? (
          <Box
            display={{ base: "none", lg: "flex" }}
            flex="1"
            maxW="320px"
            justifyContent="center"
          >
            <Button
              size="sm"
              variant="outline"
              gap={2}
              borderRadius="full"
              borderColor="rgba(102,217,255,0.35)"
              color="#66d9ff"
              _hover={{ bg: "rgba(0,170,255,0.10)" }}
              onClick={onToggle}
            >
              <FaPlay />
              Watch preview
            </Button>
          </Box>
        ) : (
          <HStack
            display={{ base: "none", lg: "flex" }}
            flex="1"
            maxW="320px"
            gap={3}
            opacity={isCurrent ? 1 : 0.35}
          >
            <Text color="gray.400" fontSize="xs" w="34px" textAlign="right">
              {clock(isCurrent ? time : 0)}
            </Text>
            <Box
              flex="1"
              h="4px"
              borderRadius="full"
              bg="rgba(255,255,255,0.12)"
              cursor={isCurrent ? "pointer" : "default"}
              onClick={(e) => {
                if (!isCurrent) return;
                const rect = e.currentTarget.getBoundingClientRect();
                onSeek((e.clientX - rect.left) / rect.width);
              }}
            >
              <Box
                h="100%"
                w={`${progress * 100}%`}
                borderRadius="full"
                bg="linear-gradient(90deg, #00aaff, #66d9ff)"
              />
            </Box>
            <Text color="gray.400" fontSize="xs" w="34px">
              {isCurrent && duration ? clock(duration) : "—"}
            </Text>
          </HStack>
        )}

        {/* Price + buy */}
        <Stack
          direction={{ base: "column", sm: "row" }}
          align={{ base: "end", sm: "center" }}
          gap={{ base: 1.5, sm: 4 }}
          flexShrink={0}
        >
          <Text color="white" fontWeight="bold" fontSize={{ base: "sm", md: "md" }}>
            {money(track.price.amount, track.price.currencyCode)}
          </Text>
          <Button
            size="sm"
            gap={2}
            px={{ base: 3, md: 5 }}
            borderRadius="full"
            bg="#00aaff"
            color="white"
            _hover={{ bg: "#008ecc" }}
            loading={buying}
            disabled={!track.availableForSale}
            onClick={onBuy}
          >
            <FaDownload />
            {track.availableForSale ? "Buy" : "Unavailable"}
          </Button>
        </Stack>
      </HStack>

      {/* Progress (mobile/tablet): thin line along the bottom of the row */}
      {isCurrent && (
        <Box
          display={{ base: "block", lg: "none" }}
          position="absolute"
          left={0}
          bottom={0}
          h="2px"
          w={`${progress * 100}%`}
          bg="#00aaff"
        />
      )}

      {sampleNotice && (
        <Text color="#66d9ff" fontSize="xs" mt={2} textAlign="right">
          Sample track — checkout activates once the Shopify store is connected.
        </Text>
      )}
    </Box>
  );
};

const SkeletonRow = () => (
  <HStack px={{ base: 3, md: 5 }} py={4} gap={4}>
    <Box className="shop-skeleton" w="56px" h="56px" borderRadius="12px" bg="rgba(255,255,255,0.06)" />
    <Stack flex="1" gap={2}>
      <Box className="shop-skeleton" h="12px" w="45%" borderRadius="full" bg="rgba(255,255,255,0.08)" />
      <Box className="shop-skeleton" h="10px" w="25%" borderRadius="full" bg="rgba(255,255,255,0.06)" />
    </Stack>
    <Box className="shop-skeleton" h="32px" w="80px" borderRadius="full" bg="rgba(255,255,255,0.06)" />
  </HStack>
);

const MusicSection = () => {
  const configured = isShopifyConfigured();
  const [tracks, setTracks] = useState<MusicTrack[]>(
    configured ? [] : sampleTracks
  );
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [noticeId, setNoticeId] = useState<string | null>(null);
  const [videoTrack, setVideoTrack] = useState<MusicTrack | null>(null);
  const { state, toggle, seek, stop } = usePreviewPlayer();
  const closeVideo = useCallback(() => setVideoTrack(null), []);

  const openPreview = (track: MusicTrack) => {
    if (track.previewVideo) {
      stop();
      setVideoTrack(track);
    } else {
      toggle(track);
    }
  };

  useEffect(() => {
    if (!configured) return;
    let cancelled = false;

    getMusicTracks()
      .then((result) => !cancelled && setTracks(result))
      .catch(
        (err) =>
          !cancelled &&
          setError(err instanceof Error ? err.message : "Unknown error")
      )
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [configured]);

  // Safari (iOS especially) restores the page from its back/forward cache
  // when the buyer returns from checkout, frozen with the Buy button still
  // loading. Reset it whenever the page is shown from that cache.
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setBuyingId(null);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const handleBuy = async (track: MusicTrack) => {
    if (!track.variantId) {
      setNoticeId(track.id);
      return;
    }
    setBuyingId(track.id);
    try {
      window.location.href = await buyNow(track.variantId);
    } catch (err) {
      setBuyingId(null);
      setError(err instanceof Error ? err.message : "Could not start checkout");
    }
  };

  return (
    <Box as="section" id="music" mb={{ base: 16, md: 20 }}>
      <Stack
        direction={{ base: "column", md: "row" }}
        justify="space-between"
        align={{ base: "start", md: "end" }}
        gap={3}
        mb={6}
      >
        <Box>
          <Badge
            px={3}
            py={1}
            mb={3}
            borderRadius="full"
            bg="rgba(0,170,255,0.14)"
            color="#66d9ff"
            border="1px solid rgba(102,217,255,0.24)"
            fontSize="0.7rem"
            letterSpacing="0.08em"
            textTransform="uppercase"
          >
            Digital Downloads
          </Badge>
          <Heading as="h2" fontSize={{ base: "2rem", md: "2.6rem" }} fontWeight="extrabold">
            Music
          </Heading>
        </Box>
        <Text color="gray.400" fontSize="sm" maxW="420px" textAlign={{ base: "left", md: "right" }}>
          Preview any track, then buy it for an instant download — the link
          appears right after checkout and is emailed to you.
        </Text>
      </Stack>

      <Box
        borderRadius="22px"
        overflow="hidden"
        bg="rgba(255,255,255,0.04)"
        border="1px solid rgba(255,255,255,0.10)"
        boxShadow="0 16px 40px rgba(0,0,0,0.30)"
      >
        {loading &&
          Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)}

        {!loading && !error && tracks.length === 0 && (
          <Box p={{ base: 8, md: 10 }} textAlign="center">
            <Box color="#66d9ff" fontSize="2xl" mb={3} display="inline-block">
              <FaMusic />
            </Box>
            <Text color="white" fontWeight="bold" fontSize="lg" mb={2}>
              New music drops soon
            </Text>
            <Text color="gray.400" fontSize="sm" maxW="420px" mx="auto">
              Tracks will be available here to preview and download. Check
              back soon.
            </Text>
          </Box>
        )}

        {!loading && error && tracks.length === 0 && (
          <Box p={8} textAlign="center">
            <Text color="white" fontWeight="bold" mb={2}>
              We couldn't load the music catalog
            </Text>
            <Text color="gray.400" fontSize="sm">
              {error}
            </Text>
          </Box>
        )}

        {!loading &&
          tracks.map((track, index) => (
            <TrackRow
              key={track.id}
              track={{ ...track, index }}
              isCurrent={state.currentId === track.id}
              playing={state.playing}
              time={state.time}
              duration={state.duration}
              buying={buyingId === track.id}
              sampleNotice={noticeId === track.id}
              onToggle={() => openPreview(track)}
              onSeek={seek}
              onBuy={() => void handleBuy(track)}
            />
          ))}
      </Box>

      {videoTrack && (
        <VideoPreviewModal
          track={videoTrack}
          price={money(videoTrack.price.amount, videoTrack.price.currencyCode)}
          buying={buyingId === videoTrack.id}
          onBuy={() => void handleBuy(videoTrack)}
          onClose={closeVideo}
        />
      )}

      {!loading && error && tracks.length > 0 && (
        <Text color="red.300" fontSize="sm" mt={3} textAlign="right">
          {error}
        </Text>
      )}
    </Box>
  );
};

export default MusicSection;
