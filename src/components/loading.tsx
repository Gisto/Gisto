import { Loader2 } from 'lucide-react';

type LoadingProps = {
  message?: string;
  className?: string;
  size?: number;
};

export const Loading = ({ message, className, size = 8 }: LoadingProps) => {
  return (
    <div
      className={
        className ||
        'flex h-screen w-full flex-col items-center justify-center gap-3 bg-background'
      }
    >
      <Loader2 className={`size-${size} animate-spin text-muted-foreground`} />
      {message && <div className="text-[13px] text-muted-foreground">{message}</div>}
    </div>
  );
};
