'use client';

import { ResourcePermission } from '@agent/shared';
import { Globe, Store } from 'lucide-react';

interface PermissionBadgeProps {
  permission: ResourcePermission;
  compact?: boolean;
}

export default function PermissionBadge({ permission, compact }: PermissionBadgeProps) {
  const Icon = permission.isPublic ? Globe : Store;
  const colorClass = permission.isPublic
    ? 'bg-sky-50 text-sky-700 border-sky-100'
    : 'bg-violet-50 text-violet-700 border-violet-100';

  return (
    <span
      className={`inline-flex items-center gap-1 border rounded-full ${colorClass} ${
        compact ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      }`}
      title={permission.reason}
    >
      <Icon className="w-3 h-3" />
      {permission.scopeLabel}
      {!compact && !permission.canWrite && (
        <span className="opacity-70">· 只读</span>
      )}
    </span>
  );
}
