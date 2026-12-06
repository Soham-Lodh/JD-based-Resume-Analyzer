import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

import { Button } from "@/components/ui/button";
import {
  analyticsConfigured,
  getStoredConsent,
  setAnalyticsConsent,
} from "@/lib/analytics";

export function ConsentNotice() {
  const [visible, setVisible] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!analyticsConfigured || getStoredConsent()) return;
    const timer = window.setTimeout(() => setVisible(true), 1600);
    return () => window.clearTimeout(timer);
  }, []);

  if (!analyticsConfigured || !visible) return null;

  const decide = (granted: boolean) => {
    setAnalyticsConsent(granted ? "granted" : "denied");
    setVisible(false);
  };

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="glass-panel fixed bottom-4 left-4 right-4 z-[65] rounded-2xl p-4 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] sm:right-auto sm:max-w-sm"
      role="dialog"
      aria-label="Analytics consent"
    >
      <p className="text-[13px] leading-6 text-muted-foreground">
        May I measure anonymous usage — pages opened and actions taken — to improve SkillSync?
        Document contents are never tracked.
      </p>
      <div className="mt-3 flex items-center gap-2">
        <Button size="sm" onClick={() => decide(true)}>
          Allow analytics
        </Button>
        <Button size="sm" variant="ghost" onClick={() => decide(false)}>
          Not now
        </Button>
      </div>
    </motion.div>
  );
}
