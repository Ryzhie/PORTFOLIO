"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { useState } from "react";

const lines = ["curious?", "look closer", "still loading...", "nice to meet you"];

export function ArchiveMascot() {
  const x = useMotionValue(0); const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 90, damping: 14 }); const sy = useSpring(y, { stiffness: 90, damping: 14 });
  const [message, setMessage] = useState(lines[0]);
  return <motion.div drag dragConstraints={{ left: -120, right: 120, top: -100, bottom: 100 }} dragElastic={.7} style={{ x: sx, y: sy }} whileTap={{ scale: .82 }} onClick={() => setMessage(lines[Math.floor(Math.random() * lines.length)])} className="archive-mascot" aria-label={`Archive mascot says ${message}`}>
    <span className="archive-mascot-face">·ᴗ·</span><span className="archive-mascot-message">{message}</span>
  </motion.div>;
}
