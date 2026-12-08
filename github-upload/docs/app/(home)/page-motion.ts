'use client';

import { useLayoutEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Scroll-linked motion shared by the inner pages: blocks rise in as they
 * arrive and drift on as they leave, headings unmask line by line, and
 * [data-parallax] layers move at their own depth. Nothing plays once and stops.
 */
export function usePageMotion(root: RefObject<HTMLElement | null>, enhanced: boolean | null) {
  useLayoutEffect(() => {
    const element = root.current;
    if (!element || !enhanced) return;
    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      element.querySelectorAll<HTMLElement>('[data-lines]').forEach(heading => {
        const lines = heading.querySelectorAll('[data-line-inner]');
        gsap.fromTo(lines, { yPercent: 118, rotate: 2 }, {
          yPercent: 0, rotate: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09, delay: 0.15,
        });
        gsap.to(heading, {
          y: -60, opacity: 0.25, ease: 'sine.in',
          scrollTrigger: { trigger: heading, start: 'bottom 35%', end: 'bottom -15%', scrub: 0.9 },
        });
      });
      element.querySelectorAll<HTMLElement>('[data-reveal]').forEach(block => {
        gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: block, start: 'top bottom', end: 'bottom top', scrub: 0.9 },
        })
          .fromTo(block, { y: 56, opacity: 0 }, { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out' })
          .to(block, { y: 0, duration: 0.36 })
          .to(block, { y: -36, opacity: 0.35, duration: 0.32, ease: 'sine.in' });
      });
      element.querySelectorAll<HTMLElement>('[data-parallax]').forEach(layer => {
        const speed = Number(layer.dataset.parallax) || 0.2;
        gsap.fromTo(layer, { y: () => -speed * 160 }, {
          y: () => speed * 160, ease: 'none',
          scrollTrigger: { trigger: layer.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.9, invalidateOnRefresh: true },
        });
      });
    }, element);
    ScrollTrigger.refresh();
    return () => context.revert();
  }, [root, enhanced]);
}
