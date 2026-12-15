"use client";

import { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { tourSteps } from "./tour-steps";
import styles from "./tour.module.css";

const TourContext = createContext(null);

export function useTourServiceForm() {
  return Boolean(useContext(TourContext)?.openService);
}

export function TourLauncher() {
  const tour = useContext(TourContext);
  return <button type="button" className={styles.launch} onClick={tour.start}>Tour do painel</button>;
}

export default function DashboardTour({ section, children }) {
  const router = useRouter();
  const [index, setIndex] = useState(-1);
  const [spotlight, setSpotlight] = useState(null);
  const dialog = useRef(null);
  const card = useRef(null);
  const title = useRef(null);
  const origin = useRef(null);
  const step = tourSteps[index];
  const waiting = step && step.section !== section;

  function navigate(next) {
    setIndex(next);
    setSpotlight(null);
    const destination = tourSteps[next].section;
    if (destination !== section) {
      router.replace(destination === "dashboard" ? "/dashboard" : "/dashboard?secao=" + destination, { scroll: false });
    }
  }

  function start() {
    origin.current = { url: window.location.pathname + window.location.search, scroll: window.scrollY };
    dialog.current.showModal();
    navigate(0);
  }

  function close() {
    const previous = origin.current;
    origin.current = null;
    dialog.current.close();
    setIndex(-1);
    setSpotlight(null);
    if (!previous) return;
    if (waiting || window.location.pathname + window.location.search !== previous.url) {
      router.replace(previous.url);
    } else {
      window.scrollTo({ top: previous.scroll, behavior: "instant" });
    }
  }

  useLayoutEffect(() => {
    if (!step || waiting) return;
    const find = (name) => name && document.querySelector('[data-tour="' + name + '"]');
    const target = find(step.target) || find(step.fallback);
    if (!target) return;

    title.current.focus({ preventScroll: true });
    const mobile = window.matchMedia("(max-width: 620px)").matches;
    const available = window.innerHeight - (mobile ? card.current.offsetHeight + 22 : 0);
    const firstRect = target.getBoundingClientRect();
    const center = firstRect.top + Math.min(firstRect.height, available - 16) / 2;
    window.scrollBy({ top: center - available / 2, behavior: "instant" });

    function update() {
      const rect = target.getBoundingClientRect();
      const top = Math.max(4, rect.top - 5);
      const left = Math.max(4, rect.left - 5);
      const right = Math.min(window.innerWidth - 4, rect.right + 5);
      const bottom = Math.min(window.innerHeight - 4, rect.bottom + 5);
      setSpotlight(right > left && bottom > top ? {
        top, left, width: right - left, height: bottom - top,
        alignLeft: rect.left + rect.width / 2 > window.innerWidth / 2,
        alignTop: rect.bottom > window.innerHeight - card.current.offsetHeight - 15
          && rect.top > card.current.offsetHeight + 18,
      } : null);
    }

    const resize = new ResizeObserver(update);
    resize.observe(target);
    resize.observe(card.current);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => {
      resize.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, [step, waiting]);

  const last = index === tourSteps.length - 1;
  return (
    <TourContext.Provider value={{ start, openService: !waiting && step?.openService }}>
      {children}
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="tour-title" aria-describedby="tour-description"
        onCancel={(event) => { event.preventDefault(); close(); }}>
        {step && <>
          {spotlight ? <div className={styles.spotlight} aria-hidden="true" style={spotlightStyle(spotlight)} />
            : <div className={styles.shade} aria-hidden="true" />}
          <div ref={card} className={styles.card} data-left={spotlight?.alignLeft} data-top={spotlight?.alignTop}>
            <div className={styles.meta}>
              <span>Etapa {index + 1} de {tourSteps.length}</span>
              <button className={styles.close} type="button" aria-label="Encerrar tour" onClick={close}>×</button>
            </div>
            <progress max={tourSteps.length} value={index + 1} aria-label="Progresso do tour" />
            <h2 ref={title} id="tour-title" tabIndex={-1}>{step.title}</h2>
            <p id="tour-description" aria-live="polite">{waiting ? "Abrindo seção…" : step.text}</p>
            <div className={styles.controls}>
              <button className={styles.back} type="button" onClick={() => navigate(index - 1)} disabled={index === 0 || waiting}>Voltar</button>
              <button className={styles.next} type="button" onClick={last ? close : () => navigate(index + 1)} disabled={waiting}>
                {last ? "Concluir tour" : "Próximo"}
              </button>
            </div>
          </div>
        </>}
      </dialog>
    </TourContext.Provider>
  );
}

function spotlightStyle({ top, left, width, height }) {
  return { top, left, width, height };
}
