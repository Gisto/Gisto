import { Info, Rss, TriangleAlert, CircleAlert } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';

import { cn, upperCaseFirst } from '@/utils';

export type ToastType = {
  title: string;
  message: string;
  type?: 'info' | 'warn' | 'error' | 'notification';
  duration?: number;
  onClose?: () => void;
  id?: string;
  style?: React.CSSProperties;
};

const Icon = ({
  type = 'notification',
  className,
}: {
  type?: 'info' | 'warn' | 'error' | 'notification';
  className?: string;
}) => {
  switch (type) {
    case 'info':
      return <Info className={cn(className, 'text-info')} />;
    case 'warn':
      return <TriangleAlert className={cn(className, 'text-warning')} />;
    case 'error':
      return <CircleAlert className={cn(className, 'text-destructive')} />;
    default:
      return <Rss className={cn(className, 'text-primary')} />;
  }
};

export const Toast = ({
  title,
  message,
  type = 'notification',
  duration = 3000,
  onClose,
  style,
}: ToastType) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, duration);

    return () => clearTimeout(timer);
  }, [duration]);

  return (
    <AnimatePresence onExitComplete={onClose}>
      {isVisible && (
        <motion.div
          data-testid="toast"
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, x: 24, transition: { duration: 0.15 } }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          style={{
            position: 'fixed',
            zIndex: 1000,
            width: 320,
            ...style,
          }}
        >
          <div className="flex items-start gap-3 rounded-lg border border-border/80 bg-popover p-3 text-popover-foreground shadow-xl">
            <Icon type={type} className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium leading-tight">
                {title ?? upperCaseFirst(type)}
              </div>
              <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{message}</div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
