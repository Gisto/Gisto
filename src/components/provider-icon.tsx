import { Cloud } from 'lucide-react';
import { useState } from 'react';

import type { AiProvider } from '@/constants/ai-providers';

import { cn } from '@/utils';

const failedFavicons = new Set<string>();

function faviconUrl(provider?: AiProvider): string | undefined {
  const explicit = provider?.iconUrl;
  if (explicit) {
    try {
      const url = new URL(explicit);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch {
      return undefined;
    }
  }
  if (!provider?.apiKeyUrl) return undefined;
  try {
    const { origin, protocol } = new URL(provider.apiKeyUrl);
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
  const url = faviconUrl(provider);

  if (Icon) return <Icon className={className} />;
  if (url && !failed && !failedFavicons.has(url)) {
    return (
      <img
        src={url}
        alt=""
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
