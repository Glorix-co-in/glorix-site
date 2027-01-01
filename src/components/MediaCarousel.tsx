import { assetUrl } from "../assetUrl";
import styles from "./MediaCarousel.module.css";
import layout from "../styles/site.module.css";
import { createEffect, createSignal, For, onSettled, Show } from "solid-js";
import { createMediaQuery } from "@solid-primitives/media";
import { createVisibilityObserver } from "@solid-primitives/intersection-observer";
import { createPageVisibility } from "@solid-primitives/page-utilities";
import { createVideoPlayer } from "@solid-primitives/video";
import PosterReveal from "./PosterReveal";
function HomeVideo(props: {
  src: string;
  loop: boolean;
  active: boolean;
  alwaysMuted: boolean;
  onEnded: () => void;
}) {
  let container!: HTMLDivElement;
  const video = createVideoPlayer(() => props.src, {
    muted: true,
    preload: "auto",
  });
  const [element, setElement] = createSignal<HTMLVideoElement>();
  const [loading, setLoading] = createSignal(true, {
    name: "home-video-loading",
  });
  const [failed, setFailed] = createSignal(false, { name: "home-video-error" });
  const [showControls, setShowControls] = createSignal(false, {
    name: "home-video-intro-controls",
  });
  let userPaused = false;
  onSettled(() => {
    video.player.className = styles.homeVideo;
    video.player.playsInline = true;
    video.player.loop = props.loop;
    video.player.addEventListener("ended", props.onEnded);
    const waiting = () => setLoading(true);
    const ready = () => {
      setLoading(false);
      setFailed(false);
    };
    const error = () => {
      setLoading(false);
      setFailed(true);
    };
    video.player.addEventListener("loadstart", waiting);
    video.player.addEventListener("waiting", waiting);
    video.player.addEventListener("playing", ready);
    video.player.addEventListener("canplay", ready);
    video.player.addEventListener("error", error);
    if (video.player.readyState >= 3) ready();
    else if (video.player.error) error();
    container.append(video.player);
    setElement(video.player);
    return () => {
      video.player.removeEventListener("ended", props.onEnded);
      video.player.removeEventListener("loadstart", waiting);
      video.player.removeEventListener("waiting", waiting);
      video.player.removeEventListener("playing", ready);
      video.player.removeEventListener("canplay", ready);
      video.player.removeEventListener("error", error);
      video.player.remove();
    };
  });
  createEffect(
    () => props.loop,
    (loop) => {
      video.player.loop = loop;
    },
    { name: "home-video-loop" },
  );
  createEffect(
    () => props.alwaysMuted,
    (alwaysMuted) => {
      if (alwaysMuted) video.setMuted(true);
    },
    { name: "home-video-muted" },
  );

  const visible = createVisibilityObserver(
    element,
    { threshold: 0.25, initialValue: false },
    (entry) => entry.isIntersecting && entry.intersectionRatio >= 0.25,
  );
  const pageVisible = createPageVisibility();
  createEffect(
    () => props.active && visible() && pageVisible() && !loading() && !failed(),
    (ready) => {
      setShowControls(ready);
      if (!ready) return;
      const timer = setTimeout(() => setShowControls(false), 4000);
      return () => clearTimeout(timer);
    },
    { name: "home-video-intro-controls-timer" },
  );
  const togglePlayback = () => {
    if (video.player.paused) {
      userPaused = false;
      void video.player.play().catch(() => {});
    } else {
      userPaused = true;
      video.setPlaying(false);
    }
  };
  createEffect(
    () => props.active && visible() && pageVisible(),
    (shouldPlay) => {
      if (shouldPlay && !userPaused) void video.player.play().catch(() => {});
      else video.setPlaying(false);
    },
    { name: "home-video-visibility" },
  );

  return (
    <>
      <div
        ref={container}
        class={styles.videoContainer}
        onClick={togglePlayback}
      />
      <Show when={props.active && loading() && !failed()}>
        <span
          class={styles.videoSpinner}
          role="status"
          aria-label="Loading video"
        />
      </Show>
      <Show when={props.active && (!loading() || failed())}>
        <button
          class={[
            styles.videoControl,
            { [styles.videoPaused]: !video.playing() || showControls() },
          ]}
          type="button"
          aria-label={video.playing() ? "Pause video" : "Play video"}
          onClick={togglePlayback}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            <Show when={video.playing()} fallback={<path d="M8 5v14l11-7z" />}>
              <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
            </Show>
          </svg>
        </button>
      </Show>
      <Show when={props.active && !props.alwaysMuted}>
        <button
          class={[
            styles.muteControl,
            { [styles.videoPaused]: !video.playing() || showControls() },
          ]}
          type="button"
          aria-label={video.muted() ? "Unmute video" : "Mute video"}
          onClick={() => video.setMuted(!video.muted())}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
            <path d="M3 9v6h4l5 4V5L7 9H3z" />
            <Show
              when={video.muted()}
              fallback={
                <path d="M15.5 8.5a5 5 0 0 1 0 7l1.4 1.4a7 7 0 0 0 0-9.8zm2.8-2.8a9 9 0 0 1 0 12.6l1.4 1.4a11 11 0 0 0 0-15.4z" />
              }
            >
              <path d="m16 9 1.4-1.4 2.1 2.1 2.1-2.1L23 9l-2.1 2.1 2.1 2.1-1.4 1.4-2.1-2.1-2.1 2.1-1.4-1.4 2.1-2.1z" />
            </Show>
          </svg>
        </button>
      </Show>
    </>
  );
}
export interface Slide {
  desktopImage: string;
  mobileImage?: string;
  alt?: string;
  href?: string;
  mediaType?: "image" | "video";
  desktopVideo?: string;
  mobileVideo?: string;
  videoMuted?: boolean;
}
export default function MediaCarousel(props: {
  slides: Slide[];
  label: string;
  home?: boolean;
  reveal?: { opensAt: number; title: string };
}) {
  const homeMobile = createMediaQuery("(max-width: 768px)");
  const eventMobile = createMediaQuery("(max-width: 1024px)");
  const mobile = () => (props.home ? homeMobile() : eventMobile());
  const [index, setIndex] = createSignal(0, { name: "carousel-index" });
  let startX = 0;
  createEffect(
    () => Boolean(props.reveal),
    () => {
      setIndex(0);
    },
    { name: "carousel-reveal-reset" },
  );
  createEffect(
    () => ({
      reveal: Boolean(props.reveal),
      current: index(),
      count: props.slides.length,
      type: props.slides[index() % Math.max(1, props.slides.length)]?.mediaType,
    }),
    ({ reveal, count, type }) => {
      if (reveal || count <= 1 || type === "video") return;
      const timer = setInterval(() => {
        if (!document.hidden)
          setIndex((value) => (value + 1) % props.slides.length);
      }, 3000);
      return () => clearInterval(timer);
    },
    { name: "carousel-autoplay" },
  );
  const image = (slide: Slide) =>
    assetUrl(
      mobile() ? slide.mobileImage || slide.desktopImage : slide.desktopImage,
    );
  const content = (
    <>
      <div
        class={styles.track}
        id="carouselTrack"
        style={{
          transform:
            "translateX(-" +
            (index() % Math.max(1, props.slides.length)) * 100 +
            "%)",
        }}
        onTouchStart={(e) => {
          startX = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const delta = e.changedTouches[0].clientX - startX;
          if (Math.abs(delta) > 40)
            setIndex(
              (v) =>
                (v + (delta < 0 ? 1 : -1) + props.slides.length) %
                Math.max(1, props.slides.length),
            );
        }}
      >
        <For each={props.slides}>
          {(slide, slideIndex) => (
            <div class={styles.slide}>
              <Show
                when={props.home && slide.mediaType === "video"}
                fallback={
                  <>
                    <div class={styles.background}>
                      <img
                        src={image(slide)}
                        alt={slide.alt || ""}
                        class={[]}
                        loading="eager"
                        fetchpriority="high"
                      />
                    </div>
                    <div class={styles.content}>
                      <img
                        src={image(slide)}
                        alt={slide.alt || props.label}
                        class={[]}
                        loading="eager"
                        fetchpriority="high"
                      />
                    </div>
                  </>
                }
              >
                <Show
                  when={
                    index() % Math.max(1, props.slides.length) ===
                      slideIndex() ||
                    (index() + 1) % Math.max(1, props.slides.length) ===
                      slideIndex()
                  }
                >
                  <HomeVideo
                    alwaysMuted={slide.videoMuted !== false}
                    active={
                      index() % Math.max(1, props.slides.length) ===
                      slideIndex()
                    }
                    loop={props.slides.length <= 1}
                    onEnded={() => {
                      if (
                        props.slides.length > 1 &&
                        index() % props.slides.length === slideIndex()
                      )
                        setIndex((value) => (value + 1) % props.slides.length);
                    }}
                    src={
                      (mobile() && slide.mobileVideo) ||
                      slide.desktopVideo ||
                      ""
                    }
                  />
                </Show>
              </Show>
            </div>
          )}
        </For>
      </div>
      <Show when={props.slides.length > 1}>
        <div class={styles.dots}>
          <For each={props.slides}>
            {(_, i) => (
              <button
                class={{
                  [styles.dot]: true,
                  [styles.active]: index() % props.slides.length === i(),
                }}
                aria-label={"Go to slide " + (i() + 1)}
                onClick={() => setIndex(i())}
              />
            )}
          </For>
        </div>
      </Show>
    </>
  );
  return (
    <Show
      when={props.home}
      fallback={
        <div class={styles.event} id="mediaContainer">
          {content}
        </div>
      }
    >
      <div
        id="home"
        class={[
          styles.home,
          layout.fullBleed,
          { [styles.revealHome]: Boolean(props.reveal) },
        ]}
        data-animate="home-carousel"
      >
        <section class={styles.viewport}>
          <Show when={props.reveal} fallback={content}>
            {(reveal) => (
              <PosterReveal opensAt={reveal().opensAt} title={reveal().title} />
            )}
          </Show>
        </section>
      </div>
    </Show>
  );
}
