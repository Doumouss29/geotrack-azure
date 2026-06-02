import React from 'react';
import { Badge } from '@/components/ui/badge';
import { PRIORITY_CONFIG } from '@/lib/constants';

export default function PriorityBadge({ priority }) {
  const config = PRIORITY_CONFIG[priority];
  if (!config) return null;

  return (
    <Badge variant="outline" className={`${config.color} border font-medium text-xs px-2 py-0.5`}>
      {config.label}
    </Badge>
  );
}