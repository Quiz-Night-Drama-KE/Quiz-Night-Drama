"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useEffect } from "react";

gsap.registerPlugin(ScrollTrigger);

/**
 * The landing page's motion, all in one place, and none of it with reduced motion:
 * smooth scrolling (Lenis), words sliding up as they scroll in, the hero shrinking into a card as you leave it,
 * How to play pinned as a story, and the hosts' curtain opening. The page is complete without it.
 */
export function LandingMotion() {
  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({ lerp: 0.12 });
      lenis.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      // Words slide up out of their line boxes. Inside the curtain they wait until the light has opened.
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((block) => {
        const isLong = (block.textContent ?? "").length > 40;
        gsap.from(block.querySelectorAll("[data-reveal-word]"), {
          yPercent: 110,
          duration: 0.9,
          ease: "power4.out",
          stagger: isLong ? 0.025 : 0.06,
          delay: Number(block.dataset.revealDelay ?? 0),
          scrollTrigger: { trigger: block, start: block.closest("[data-curtain]") ? "top 65%" : "top 88%" },
        });
      });

      // Leaving the hero: the stage eases back into a rounded card.
      const hero = document.querySelector<HTMLElement>("[data-hero]");
      if (hero) {
        gsap.to(hero, {
          scale: 0.9,
          borderRadius: "2.5rem",
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
        });
      }

      const stopCards = setUpHeroCards();
      setUpStory();

      // The venue card swings in, then the right answer lights up.
      const venueCard = document.querySelector<HTMLElement>("[data-venue-card]");
      if (venueCard) {
        gsap
          .timeline({ scrollTrigger: { trigger: venueCard, start: "top 80%" } })
          .from(venueCard, { y: 120, rotation: 14, opacity: 0, duration: 1, ease: "back.out(1.4)" })
          .to(venueCard.querySelector("[data-venue-answer]"), { borderColor: "var(--magenta-700)", scale: 1.06, duration: 0.35, ease: "back.out(3)" }, "+=0.3");
      }

      // The curtain call: a circle of light opens from the bottom.
      const curtain = document.querySelector<HTMLElement>("[data-curtain]");
      if (curtain) {
        gsap.fromTo(
          curtain,
          { clipPath: "circle(8% at 50% 100%)" },
          { clipPath: "circle(150% at 50% 100%)", ease: "none", scrollTrigger: { trigger: curtain, start: "top bottom", end: "top 20%", scrub: true } },
        );
      }

      return () => {
        stopCards?.();
        document.querySelector("[data-story]")?.classList.remove("is-story");
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });
    return () => media.revert();
  }, []);
  return null;
}

/** How to play: pin the section and move through the steps; the phone stays, its screen and the stage colour change. */
function setUpStory() {
  const story = document.querySelector<HTMLElement>("[data-story]");
  if (!story) return;
  const steps = gsap.utils.toArray<HTMLElement>("[data-story-step]", story);
  const shots = gsap.utils.toArray<HTMLElement>("[data-story-shot]", story);
  const panels = gsap.utils.toArray<SVGRectElement>("[data-story-panel]", story);
  const stages = (story.dataset.stages ?? "").split(",");
  story.classList.add("is-story");

  gsap.set(steps.slice(1), { autoAlpha: 0, yPercent: 30 });
  gsap.set(shots.slice(1), { autoAlpha: 0, scale: 1.08 });
  const timeline = gsap.timeline({
    defaults: { ease: "power2.inOut" },
    scrollTrigger: { trigger: story, start: "top top", end: `+=${steps.length * 100}%`, pin: true, scrub: 0.6 },
  });
  timeline.to(panels.slice(0, 2), { fillOpacity: 0.7, duration: 0.5 });
  for (let index = 1; index < steps.length; index += 1) {
    timeline
      .to(steps[index - 1], { autoAlpha: 0, yPercent: -30, duration: 0.5 }, `step${index}`)
      .to(steps[index], { autoAlpha: 1, yPercent: 0, duration: 0.5 }, `step${index}+=0.25`)
      .to(shots[index - 1], { autoAlpha: 0, scale: 0.94, duration: 0.5 }, `step${index}`)
      .to(shots[index], { autoAlpha: 1, scale: 1, duration: 0.5 }, `step${index}+=0.15`)
      .to(story, { backgroundColor: stages[index], duration: 0.75 }, `step${index}`)
      .to(panels.slice(index * 2, index * 2 + 2), { fillOpacity: 0.7, duration: 0.5 }, `step${index}+=0.3`)
      .to({}, { duration: 0.5 });
  }
}

/** The hero's team cards: dealt in one by one (after the splash, when it plays), then leaning toward the pointer. */
function setUpHeroCards() {
  const cards = gsap.utils.toArray<HTMLElement>("[data-hero-card] > div");
  if (cards.length === 0) return;
  const splashShowing = document.querySelector<HTMLElement>(".landing-splash:not([hidden])");
  gsap.from(cards, {
    y: 80,
    rotate: (index) => [-18, 0, 18][index] ?? 0,
    autoAlpha: 0,
    duration: 0.8,
    ease: "back.out(1.4)",
    stagger: 0.12,
    delay: splashShowing ? 1.9 : 0.2,
  });
  if (!window.matchMedia("(pointer: fine)").matches) return;
  const leanX = cards.map((card) => gsap.quickTo(card, "rotationY", { duration: 0.6, ease: "power3" }));
  const leanY = cards.map((card) => gsap.quickTo(card, "rotationX", { duration: 0.6, ease: "power3" }));
  gsap.set(cards, { transformPerspective: 800 });
  const onMove = (event: PointerEvent) => {
    const x = event.clientX / window.innerWidth - 0.5;
    const y = event.clientY / window.innerHeight - 0.5;
    cards.forEach((_, index) => {
      leanX[index](x * 18);
      leanY[index](-y * 14);
    });
  };
  window.addEventListener("pointermove", onMove);
  return () => window.removeEventListener("pointermove", onMove);
}
