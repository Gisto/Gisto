import { Cloud } from 'lucide-react';
import { useState } from 'react';

import type { AiProvider } from '@/constants/ai-providers';

import { cn } from '@/utils';

const failedFavicons = new Set<string>();

function faviconUrl(apiKeyUrl?: string): string | undefined {
  if (!apiKeyUrl) return undefined;
  try {
    const { origin, protocol } = new URL(apiKeyUrl);
    if (protocol !== 'https:' && protocol !== 'http:') return undefined;
    return `${origin}/favicon.ico`;
  } catch {
    return undefined;
  }
}

export function ProviderIcon({
  provider,
  className,
}: {
  provider?: AiProvider;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const Icon = provider?.icon;
  const url = faviconUrl(provider?.apiKeyUrl);

  if (Icon) return <Icon className={className} />;
  if (url && !failed && !failedFavicons.has(url)) {
    return (
      <img
        src={url}
        alt={provider?.label ?? ''}
        className={cn('object-contain', className)}
        onError={() => {
          failedFavicons.add(url);
          setFailed(true);
        }}
      />
    );
  }
  return <Cloud className={className} />;
}
