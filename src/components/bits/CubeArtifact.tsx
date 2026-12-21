"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

export function CubeArtifact() {
  const x = useMotionValue(0); const y = useMotionValue(0);
  const rotateY = useSpring(useTransform(x, [-100, 100], [-22, 22]), { stiffness: 120, damping: 18 });
  const rotateX = useSpring(useTransform(y, [-100, 100], [22, -22]), { stiffness: 120, damping: 18 });
  return <motion.div className="cube-artifact" style={{ rotateX, rotateY }} onPointerMove={(event) => { const r = event.currentTarget.getBoundingClientRect(); x.set(event.clientX - r.left - r.width / 2); y.set(event.clientY - r.top - r.height / 2); }}>
    {Array.from({ length: 9 }, (_, i) => <span key={i} className={`cubelet cubelet-${i}`} />)}
  </motion.div>;
}
