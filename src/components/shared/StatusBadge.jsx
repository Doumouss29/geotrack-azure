import React from 'react';
import { Badge } from '@/components/ui/badge';
import { STATUS_CONFIG } from '@/lib/constants';

export default function StatusBadge({ status, size = 'default' }) {
  const config = STATUS_CONFIG[status];
  if (!config) return null;

  return (
    <Badge
      variant="outline"
      className={`${config.color} border font-medium ${size === 'sm' ? 'text-[10px] px-1.5 py-0' : 'text-xs px-2 py-0.5'}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot} mr-1.5 inline-block`} />
      {config.label}
    </Badge>
  );
}