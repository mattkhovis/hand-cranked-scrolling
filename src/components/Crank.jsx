import { motion } from 'framer-motion';
import { RefreshCw } from 'lucide-react';

export default function Crank({ angle, onPointerDown, onPointerMove, onPointerUp, crankRef, disabled }) {
  return (
    <div className="crank-shell">
      <div className="crank-label">Manual feed drive</div>
      <button
        ref={crankRef}
        className="crank"
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onLostPointerCapture={onPointerUp}
        disabled={disabled}
        aria-label="Crank the feed"
      >
        <motion.span
          className="crank-ring"
          animate={{ rotate: angle }}
          transition={{ type: 'spring', stiffness: 110, damping: 18, mass: 0.4 }}
        >
          <span className="crank-arm crank-arm-top" />
          <span className="crank-arm crank-arm-right" />
          <span className="crank-arm crank-arm-bottom" />
          <span className="crank-arm crank-arm-left" />
          <span className="crank-center">
            <RefreshCw size={24} />
          </span>
        </motion.span>
      </button>
      <div className="crank-instructions">
        Drag in a circular motion. Stopping makes the feed sag.
      </div>
    </div>
  );
}
