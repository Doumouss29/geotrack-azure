import React from 'react';
import { Badge } from '@/components/ui/badge';
import { TYPE_CONFIG } from '@/lib/constants';

export default function TypeBadge({ type }) {
  const config = TYPE_CONFIG[type];
  if (!config) return null;

  return (
    <Badge variant="outline" className={`${config.color} border font-medium text-xs px-2 py-0.5`}>
      {config.label}
    </Badge>
  );
}