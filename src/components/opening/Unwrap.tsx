import { motion } from "motion/react";
import { FakeFeed } from "./FakeFeed";

/** The feed splits along a diagonal ribbon and peels away like torn wrapping paper. */
export function Unwrap({ offset }: { offset: number }) {
  const ease = [0.55, 0, 0.75, 0.6] as const;
  return (
    <>
      <motion.div
        className="unwrap-half"
        style={{ clipPath: "polygon(0 0, 100% 0, 100% 38%, 0 62%)", transformOrigin: "0% 0%" }}
        initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
        animate={{ x: "-30%", y: "-45%", rotate: -8, opacity: 0 }}
        transition={{ duration: 0.5, ease }}
      >
        <FakeFeed offset={offset} />
      </motion.div>
      <motion.div
        className="unwrap-half"
        style={{ clipPath: "polygon(0 62%, 100% 38%, 100% 100%, 0 100%)", transformOrigin: "100% 100%" }}
        initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
        animate={{ x: "30%", y: "45%", rotate: 8, opacity: 0 }}
        transition={{ duration: 0.5, ease }}
      >
        <FakeFeed offset={offset} />
      </motion.div>
      <motion.svg
        className="unwrap-half"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        style={{ pointerEvents: "none" }}
      >
        <line x1="0" y1="62" x2="100" y2="38" stroke="#FFD23F" strokeWidth="0.8" vectorEffect="non-scaling-stroke" style={{ filter: "drop-shadow(0 0 6px #FF3D8B)" }} />
      </motion.svg>
    </>
  );
}
