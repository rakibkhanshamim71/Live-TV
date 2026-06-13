"use client";

import { useEffect, useLayoutEffect, useReducer, useRef } from "react";
import Hls, { ErrorData, ErrorTypes, Events } from "hls.js";
import { useAppContext } from "../providers/AppProvider";
import ReusableImage from "./ReusableImage";

// ─── Types ────────────────────────────────────────────────────────────────────

type PlayerStatus =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "buffering"
  | "error"
  | "fatal";

interface PlayerError {
  type: "network" | "media" | "other";
  message: string;
  retryable: boolean;
}

interface PlayerState {
  status: PlayerStatus;
  error: PlayerError | null;
  retryCount: number;
}

type PlayerAction =
  | { type: "RESET" }
  | { type: "LOADING"; attempt: number }
  | { type: "PLAYING" }
  | { type: "PAUSED" }
  | { type: "BUFFERING" }
  | { type: "RETRY"; attempt: number }
  | { type: "ERROR"; error: PlayerError }
  | { type: "FATAL"; error: PlayerError }
  | { type: "CLEAR_RETRY" };

// ─── Reducer — single dispatch replaces cascading setStates ──────────────────

const initialState: PlayerState = {
  status: "idle",
  error: null,
  retryCount: 0,
};

function playerReducer(state: PlayerState, action: PlayerAction): PlayerState {
  switch (action.type) {
    case "RESET":
      return initialState;
    case "LOADING":
      return { status: "loading", error: null, retryCount: action.attempt };
    case "PLAYING":
      return { ...state, status: "playing", error: null };
    case "PAUSED":
      return { ...state, status: "paused" };
    case "BUFFERING":
      return { ...state, status: "buffering" };
    case "RETRY":
      return { ...state, status: "buffering", retryCount: action.attempt };
    case "ERROR":
      return { ...state, status: "error", error: action.error };
    case "FATAL":
      return { ...state, status: "fatal", error: action.error };
    case "CLEAR_RETRY":
      return { ...state, retryCount: 0 };
    default:
      return state;
  }
}

// ─── Constants ────────────────────────────────────────────────────────────────

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;
const BUFFER_STALL_TIMEOUT_MS = 8000;

const HLS_CONFIG: Partial<Hls["config"]> = {
  enableWorker: true,
  lowLatencyMode: false,
  backBufferLength: 30,
  maxBufferLength: 30,
  maxMaxBufferLength: 60,
  maxBufferSize: 60 * 1_000_000,
  maxBufferHole: 0.5,
  highBufferWatchdogPeriod: 2,
  nudgeOffset: 0.1,
  nudgeMaxRetry: 3,
  xhrSetup(xhr: XMLHttpRequest) {
    xhr.timeout = 10_000;
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function classifyHlsError(data: ErrorData): PlayerError {
  if (data.type === ErrorTypes.NETWORK_ERROR)
    return {
      type: "network",
      message: "Stream unavailable. Check your connection or the stream URL.",
      retryable: true,
    };
  if (data.type === ErrorTypes.MEDIA_ERROR)
    return {
      type: "media",
      message: "Media decoding error. The stream format may be unsupported.",
      retryable: true,
    };
  return {
    type: "other",
    message: "An unexpected stream error occurred.",
    retryable: false,
  };
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function LiveBadge({ buffering }: { buffering: boolean }) {
  return (
    <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5">
      {buffering && (
        <span className="rounded bg-yellow-500/90 px-2 py-1 text-xs font-bold text-black animate-pulse">
          BUFFERING
        </span>
      )}
      <span className="flex items-center gap-1 rounded bg-red-600 px-2 py-1 text-xs font-bold text-white">
        <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
        LIVE
      </span>
    </div>
  );
}

function ChannelOverlay({
  logo,
  name,
  group,
}: {
  logo?: string;
  name: string;
  group?: string;
}) {
  return (
    <div className="absolute top-4 left-4 z-10 flex items-center gap-3 rounded-lg bg-black/60 px-3 py-2 backdrop-blur">
      {logo && (
        <ReusableImage
          width={40}
          height={40}
          src={logo}
          alt={name}
          className="h-10 w-10 rounded object-cover"
        />
      )}
      <div>
        <h2 className="text-sm font-semibold text-white leading-tight">
          {name}
        </h2>
        {group && (
          <p className="text-xs text-zinc-300 leading-tight">{group}</p>
        )}
      </div>
    </div>
  );
}

function LoadingOverlay() {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/70 gap-3 pointer-events-none">
      <div className="h-10 w-10 rounded-full border-4 border-zinc-600 border-t-white animate-spin" />
      <p className="text-sm text-zinc-300">Connecting to stream…</p>
    </div>
  );
}

function ErrorOverlay({
  error,
  retryCount,
  onRetry,
}: {
  error: PlayerError;
  retryCount: number;
  onRetry: () => void;
}) {
  const isFatal = !error.retryable || retryCount >= MAX_RETRIES;
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 gap-4 p-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-600/20 border border-red-600/40">
        <svg
          className="h-6 w-6 text-red-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>
      </div>
      <div>
        <p className="text-sm font-semibold text-white mb-1">
          {isFatal ? "Stream Failed" : "Stream Error"}
        </p>
        <p className="text-xs text-zinc-400 max-w-xs">{error.message}</p>
        {retryCount > 0 && retryCount < MAX_RETRIES && (
          <p className="text-xs text-zinc-500 mt-1">
            Attempt {retryCount} of {MAX_RETRIES}
          </p>
        )}
      </div>
      {isFatal ? (
        <p className="text-xs text-zinc-500">
          Please check the stream URL or try a different channel.
        </p>
      ) : (
        <button
          onClick={onRetry}
          className="rounded-md bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 active:scale-95 transition-all"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Player() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stallTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Stable callback ref — updated in useLayoutEffect, never during render
  const initStreamRef = useRef<
    (url: string, attempt: number) => (() => void) | undefined
  >(() => undefined);

  const { channel } = useAppContext();
  const [state, dispatch] = useReducer(playerReducer, initialState);

  // ── Low-level helpers (stable — only touch refs/DOM, never state) ────────

  function clearTimers() {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    if (stallTimerRef.current) {
      clearTimeout(stallTimerRef.current);
      stallTimerRef.current = null;
    }
  }

  function destroyHls() {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  }

  function armStallTimer() {
    if (stallTimerRef.current) clearTimeout(stallTimerRef.current);
    stallTimerRef.current = setTimeout(
      () => dispatch({ type: "BUFFERING" }),
      BUFFER_STALL_TIMEOUT_MS,
    );
  }

  // ── initStream — captures dispatch (stable) and refs (by ref), safe ──────

  function buildInitStream() {
    return function initStream(url: string, attempt: number) {
      const video = videoRef.current;
      if (!video) return;

      destroyHls();
      clearTimers();
      // Single dispatch → single re-render (replaces three cascading setStates)
      dispatch({ type: "LOADING", attempt });

      if (!Hls.isSupported()) {
        if (video.canPlayType("application/vnd.apple.mpegurl")) {
          video.src = url;
          video.load();
          video.play().catch(() => {});
          dispatch({ type: "PLAYING" });
        } else {
          dispatch({
            type: "FATAL",
            error: {
              type: "other",
              message: "Your browser does not support HLS playback.",
              retryable: false,
            },
          });
        }
        return;
      }

      const hls = new Hls(HLS_CONFIG);
      hlsRef.current = hls;
      hls.loadSource(url);
      hls.attachMedia(video);

      hls.on(Events.MANIFEST_PARSED, () => {
        dispatch({ type: "CLEAR_RETRY" });
        video.play().catch(() => {});
      });

      hls.on(Events.ERROR, (_, data) => {
        if (!data.fatal) {
          console.warn("[Player] non-fatal:", data.details);
          return;
        }
        const err = classifyHlsError(data);
        if (err.retryable && attempt < MAX_RETRIES) {
          dispatch({ type: "RETRY", attempt: attempt + 1 });
          retryTimerRef.current = setTimeout(
            () => {
              // Calls the always-current version via the ref — no circular dep
              initStreamRef.current(url, attempt + 1);
            },
            RETRY_DELAY_MS * (attempt + 1),
          );
        } else {
          dispatch({ type: "FATAL", error: { ...err, retryable: false } });
          destroyHls();
        }
      });

      const onWaiting = () => {
        dispatch({ type: "BUFFERING" });
        armStallTimer();
      };
      const onPlaying = () => {
        dispatch({ type: "PLAYING" });
        clearTimeout(stallTimerRef.current!);
      };
      const onPause = () => dispatch({ type: "PAUSED" });
      const onStalled = () => {
        dispatch({ type: "BUFFERING" });
        armStallTimer();
      };
      const onMediaErr = () => {
        const msg = video.error?.message ?? "Unknown media error.";
        dispatch({
          type: "ERROR",
          error: { type: "media", message: msg, retryable: true },
        });
      };

      video.addEventListener("waiting", onWaiting);
      video.addEventListener("playing", onPlaying);
      video.addEventListener("pause", onPause);
      video.addEventListener("stalled", onStalled);
      video.addEventListener("error", onMediaErr);

      // Return cleanup for the effect to call
      return () => {
        video.removeEventListener("waiting", onWaiting);
        video.removeEventListener("playing", onPlaying);
        video.removeEventListener("pause", onPause);
        video.removeEventListener("stalled", onStalled);
        video.removeEventListener("error", onMediaErr);
      };
    };
  }

  // FIX 1 — update the ref in useLayoutEffect (before paint, after render)
  // instead of directly during render. The React Compiler forbids bare
  // `ref.current = x` in the render body; useLayoutEffect is the correct place.
  useLayoutEffect(() => {
    initStreamRef.current = buildInitStream();
  }); // no dep array → runs after every render, keeping the ref fresh

  // ── Effect: channel URL change ───────────────────────────────────────────

  useEffect(() => {
    if (!channel?.url) {
      // FIX 2 — single dispatch replaces three sequential setStates.
      // useReducer dispatches inside effects are always fine; it's multiple
      // independent setState() calls that the compiler flags as cascading.
      dispatch({ type: "RESET" });
      destroyHls();
      clearTimers();
      return;
    }

    // initStreamRef.current is guaranteed fresh by the useLayoutEffect above
    const cleanup = initStreamRef.current(channel.url, 0);
    return () => {
      cleanup?.();
      destroyHls();
      clearTimers();
    };
  }, [channel?.url]);

  // ── Manual retry ─────────────────────────────────────────────────────────
  // FIX 3 — plain function, no useCallback; React Compiler has no deps to
  // misinterpret. Calling via initStreamRef avoids re-capturing stale closures.

  function handleRetry() {
    if (!channel?.url) return;
    initStreamRef.current(channel.url, 0);
  }

  // ─── Render ──────────────────────────────────────────────────────────────

  if (!channel) {
    return (
      <section className="w-full mb-4">
        <div className="aspect-video rounded-xl flex flex-col items-center justify-center gap-3 border border-zinc-800 text-zinc-500">
          <svg
            className="h-10 w-10 opacity-30"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 20.25h12m-7.5-3v3m3-3v3m-10.125-3h17.25c.621 0 1.125-.504 1.125-1.125V4.875C19.125 4.254 18.621 3.75 18 3.75H5.625c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125z"
            />
          </svg>
          <p className="text-sm">Select a channel to start watching</p>
        </div>
      </section>
    );
  }

  const { status, error, retryCount } = state;
  const isBuffering = status === "buffering" || status === "loading";
  const hasError = (status === "error" || status === "fatal") && error !== null;

  return (
    <>
      {channel?.url && (
        <section className="w-full mb-4">
          <div className="relative overflow-hidden rounded-xl bg-black">
            <video
              ref={videoRef}
              controls
              playsInline
              autoPlay
              className="w-full aspect-video bg-black"
              poster={channel.logo}
              aria-label={`Live stream: ${channel.name}`}
            />

            {isBuffering && !hasError && <LoadingOverlay />}
            {hasError && error && (
              <ErrorOverlay
                error={error}
                retryCount={retryCount}
                onRetry={handleRetry}
              />
            )}
            <ChannelOverlay
              logo={channel.logo}
              name={channel.name}
              group={channel.group}
            />
            <LiveBadge buffering={isBuffering && !hasError} />
          </div>

          <div className="my-4 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="text-lg font-semibold leading-tight">
                {channel.name}
              </h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  status === "playing"
                    ? "bg-green-900/50 text-green-400"
                    : status === "buffering" || status === "loading"
                      ? "bg-yellow-900/50 text-yellow-400"
                      : status === "error" || status === "fatal"
                        ? "bg-red-900/50 text-red-400"
                        : "bg-zinc-800 text-zinc-400"
                }`}
              >
                {status === "playing"
                  ? "● Live"
                  : status === "buffering" || status === "loading"
                    ? "○ Buffering"
                    : status === "error" || status === "fatal"
                      ? "✕ Error"
                      : status === "paused"
                        ? "⏸ Paused"
                        : "—"}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
              {channel.group && (
                <span className="rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-300">
                  {channel.group}
                </span>
              )}
              {retryCount > 0 && retryCount < MAX_RETRIES && (
                <span className="rounded bg-yellow-900/40 px-2 py-1 text-xs text-yellow-400">
                  Retry {retryCount}/{MAX_RETRIES}
                </span>
              )}
            </div>

            <p
              className="mt-3 break-all text-xs text-zinc-600 select-all"
              title={channel.url}
            >
              {channel.url}
            </p>
          </div>
        </section>
      )}
    </>
  );
}
