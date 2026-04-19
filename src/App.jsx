import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import Crank from './components/Crank';
import FeedItem from './components/FeedItem';
import SuccessZone from './components/SuccessZone';
import mockData from './mockData.json';

const LIFT_PER_DEGREE = 2;
const GRAVITY_PER_FRAME = 5;
const CRANK_DAMPING = 0.82;
const IDLE_VELOCITY_CUTOFF = 0.35;
const STATIC_NEWS = mockData;

function normalizeDelta(nextAngle, previousAngle) {
  let delta = nextAngle - previousAngle;

  while (delta > 180) delta -= 360;
  while (delta < -180) delta += 360;

  return delta;
}

function dedupeHeadlines(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = item.title.trim().toLowerCase();
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export default function App() {
  const crankRef = useRef(null);
  const draggingRef = useRef(false);
  const lastAngleRef = useRef(0);
  const yOffsetRef = useRef(0);
  const crankVelocityRef = useRef(0);
  const frameRef = useRef(0);
  const [angle, setAngle] = useState(0);
  const [yOffset, setYOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [headlines, setHeadlines] = useState(() => STATIC_NEWS.slice(0, 5));
  const [headlineIndex, setHeadlineIndex] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadHeadlines() {
      const apiKey = import.meta.env.VITE_NEWS_API_KEY;

      if (!apiKey) {
        setHeadlines(STATIC_NEWS.slice(0, 8));
        return;
      }

      try {
        const response = await fetch(
          `https://newsapi.org/v2/top-headlines?country=us&pageSize=10&apiKey=${apiKey}`,
        );
        if (!response.ok) {
          throw new Error(`NewsAPI request failed with ${response.status}`);
        }

        const data = await response.json();
        if (data.status && data.status !== 'ok') {
          throw new Error(data.message || 'NewsAPI returned a non-ok status');
        }

        const fetched = Array.isArray(data.articles)
          ? data.articles.map((article) => ({
              title: article.title || 'Untitled dispatch',
              source: article.source?.name || 'NewsAPI',
            }))
          : [];
        const filtered = dedupeHeadlines(fetched).slice(0, 10);

        if (!cancelled && filtered.length > 0) {
          setHeadlines(filtered);
        }
      } catch {
        if (!cancelled) {
          setHeadlines(STATIC_NEWS.slice(0, 8));
        }
      }
    }

    loadHeadlines();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    yOffsetRef.current = yOffset;
  }, [yOffset]);

  useEffect(() => {
    draggingRef.current = isDragging;
  }, [isDragging]);

  useEffect(() => {
    let active = true;

    const animateGravity = () => {
      if (!active) {
        return;
      }

      if (!draggingRef.current) {
        crankVelocityRef.current *= CRANK_DAMPING;

        if (Math.abs(crankVelocityRef.current) <= IDLE_VELOCITY_CUTOFF) {
          const nextOffset = Math.max(0, yOffsetRef.current - GRAVITY_PER_FRAME);
          yOffsetRef.current = nextOffset;
          setYOffset(yOffsetRef.current);
        } else if (crankVelocityRef.current < 0) {
          const rebound = Math.max(0, yOffsetRef.current + crankVelocityRef.current * LIFT_PER_DEGREE * 0.2);
          yOffsetRef.current = rebound;
          setYOffset(rebound);
        }
      }

      frameRef.current = window.requestAnimationFrame(animateGravity);
    };

    frameRef.current = window.requestAnimationFrame(animateGravity);

    return () => {
      active = false;
      window.cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const currentHeadline = useMemo(() => headlines[headlineIndex % headlines.length], [headlines, headlineIndex]);

  function getPointerAngle(event) {
    const target = crankRef.current;
    if (!target) {
      return 0;
    }

    const rect = target.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const pointX = event.clientX;
    const pointY = event.clientY;

    return (Math.atan2(pointY - centerY, pointX - centerX) * 180) / Math.PI;
  }

  function applyLift(deltaDegrees) {
    const nextLift = yOffsetRef.current + deltaDegrees * LIFT_PER_DEGREE;
    const lift = Math.max(0, nextLift);
    yOffsetRef.current = lift;
    setYOffset(lift);
    crankVelocityRef.current = deltaDegrees;
  }

  function handlePointerDown(event) {
    event.currentTarget.setPointerCapture(event.pointerId);
    draggingRef.current = true;
    setIsDragging(true);
    lastAngleRef.current = getPointerAngle(event.nativeEvent);
  }

  function handlePointerMove(event) {
    if (!draggingRef.current) {
      return;
    }

    const nextAngle = getPointerAngle(event.nativeEvent);
    const delta = normalizeDelta(nextAngle, lastAngleRef.current);

    lastAngleRef.current = nextAngle;
    setAngle((current) => current + delta);
    applyLift(Math.max(0, delta));

    if (delta > 0) {
      setHeadlineIndex((current) => (current + 1) % headlines.length);
    }
  }

  function finishDrag(event) {
    draggingRef.current = false;
    setIsDragging(false);
    crankVelocityRef.current = 0;

    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer capture may already be released.
    }
  }

  function resetFeed() {
    yOffsetRef.current = 0;
    crankVelocityRef.current = 0;
    setYOffset(0);
    setHeadlineIndex(0);
    setAngle(0);
  }

  return (
    <main className="app-shell">
      <div className="noise-layer" />
      <SuccessZone />

      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">The Hand-Cranked Scrolling</p>
          <h1>News only rises if you earn it.</h1>
          <p className="lede">
            Drag the crank in circles, drag the story upward, then fight gravity long enough to read it.
          </p>
        </div>

        <Crank
          angle={angle}
          crankRef={crankRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          disabled={false}
        />

        <div className="control-strip">
          <button className="reset-button" type="button" onClick={resetFeed}>
            <RotateCcw size={16} />
            Reset the contraption
          </button>
          <span className="status-pill">{isDragging ? 'Cranking' : 'Slipping'}</span>
        </div>
      </section>

      <section className="feed-stage" aria-live="polite">
        <FeedItem
          headline={currentHeadline?.title ?? 'No headline available'}
          source={currentHeadline?.source ?? 'Mock Bureau'}
          yOffset={yOffset}
        />
      </section>

      <motion.footer
        className="footer-note"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        The top band is only a visual reference. Gravity keeps pulling.
      </motion.footer>
    </main>
  );
}
