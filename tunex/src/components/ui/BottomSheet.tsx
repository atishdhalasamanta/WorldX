"use client";

import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { useEffect, useRef, useCallback, useState } from "react";

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  snapPoints?: number[];
  initialSnap?: number;
}

export function BottomSheet({
  isOpen,
  onClose,
  children,
  title,
  snapPoints = [0.5, 0.85],
  initialSnap = 0,
}: BottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const y = useMotionValue(0);

  const [currentSnap, setCurrentSnap] = useState(() =>
    Math.min(Math.max(initialSnap, 0), Math.max(snapPoints.length - 1, 0))
  );

  const [windowHeight, setWindowHeight] = useState(0);

  /*
   * Never access window during render.
   * The initial value is 0 for SSR.
   */
  useEffect(() => {
    const updateHeight = () => {
      setWindowHeight(window.innerHeight);
    };

    updateHeight();

    window.addEventListener("resize", updateHeight);

    return () => {
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

  /*
   * Keep the snap index safe without setState inside an effect.
   */
  const safeCurrentSnap =
    snapPoints.length > 0
      ? Math.min(Math.max(currentSnap, 0), snapPoints.length - 1)
      : 0;

  const safeSnapPoint =
    snapPoints[safeCurrentSnap] ?? snapPoints[0] ?? 0.5;

  const backdropOpacity = useTransform(y, [0, 300], [0.6, 0]);

  const sheetHeight =
    windowHeight > 0
      ? safeSnapPoint * windowHeight
      : undefined;

  const handleDragEnd = useCallback(
    (
      _event: MouseEvent | TouchEvent | PointerEvent,
      info: PanInfo
    ) => {
      if (windowHeight <= 0 || snapPoints.length === 0) {
        return;
      }

      const offset = info.offset.y;
      const velocity = info.velocity.y;

      // Swipe down -> close
      if (offset > 150 || velocity > 500) {
        onClose();
        return;
      }

      const currentPoint =
        (snapPoints[safeCurrentSnap] ?? 0.5) * windowHeight;

      const draggedHeight = currentPoint - offset;

      let closestSnap = safeCurrentSnap;
      let closestDistance = Number.POSITIVE_INFINITY;

      snapPoints.forEach((point, index) => {
        const pointHeight = point * windowHeight;
        const distance = Math.abs(pointHeight - draggedHeight);

        if (distance < closestDistance) {
          closestDistance = distance;
          closestSnap = index;
        }
      });

      if (closestSnap !== safeCurrentSnap) {
        setCurrentSnap(closestSnap);
      }
    },
    [
      onClose,
      safeCurrentSnap,
      snapPoints,
      windowHeight,
    ]
  );

  /*
   * Reset sheet position when opened/closed.
   * No state update here.
   */
  useEffect(() => {
    if (!isOpen) {
      y.set(0);
    }
  }, [isOpen, y]);

  /*
   * Escape key
   */
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            style={{ opacity: backdropOpacity }}
          />

          {/* Bottom Sheet */}
          <motion.div
            ref={sheetRef}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 300,
            }}
            drag="y"
            dragConstraints={{
              top: 0,
              bottom: 0,
            }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            className="relative w-full max-w-lg overflow-hidden rounded-t-3xl border-t border-violet-500/20 bg-[#0a0508] shadow-2xl"
            style={{
              height: sheetHeight ?? "50dvh",
            }}
          >
            {/* Handle */}
            <div className="flex justify-center pb-1 pt-3">
              <div className="h-1.5 w-12 rounded-full bg-violet-950/60" />
            </div>

            {/* Title */}
            {title && (
              <div className="border-b border-violet-500/20 px-4 py-2">
                <h3 className="text-center text-lg font-semibold text-tx-heading">
                  {title}
                </h3>
              </div>
            )}

            {/* Content */}
            <div className="h-full overflow-y-auto p-4 scrollbar-hidden">
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}