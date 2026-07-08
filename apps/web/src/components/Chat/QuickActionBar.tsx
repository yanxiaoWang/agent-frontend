'use client';

import { QuickAction, QuickActionGroupView } from '@agent/shared';

interface QuickActionBarProps {
  groupedViews: QuickActionGroupView[];
  onAction: (action: QuickAction) => void;
  disabled?: boolean;
  variant?: 'pill' | 'chip';
  showGroupLabel?: boolean;
}

function ActionButton({
  action,
  onAction,
  disabled,
  variant,
}: {
  action: QuickAction;
  onAction: (action: QuickAction) => void;
  disabled?: boolean;
  variant: 'pill' | 'chip';
}) {
  const isPurple = action.color === 'purple';
  const baseClass = variant === 'pill'
    ? 'px-5 py-2.5 bg-white border border-purple-100 text-purple-700 text-sm rounded-full hover:bg-purple-50 hover:border-purple-200 transition-all shadow-sm'
    : `px-4 py-2 rounded-full text-sm font-medium transition-all ${
        isPurple
          ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white'
          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
      } disabled:opacity-50 disabled:cursor-not-allowed`;

  return (
    <button
      type="button"
      onClick={() => onAction(action)}
      disabled={disabled}
      className={`relative ${baseClass}`}
    >
      <span>{action.label}</span>
      {action.badgeCount != null && action.badgeCount > 0 && (
        <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-semibold leading-none">
          {action.badgeCount > 99 ? '99+' : action.badgeCount}
        </span>
      )}
    </button>
  );
}

export default function QuickActionBar({
  groupedViews,
  onAction,
  disabled,
  variant = 'chip',
  showGroupLabel = false,
}: QuickActionBarProps) {
  if (!groupedViews.length) return null;

  if (!showGroupLabel) {
    const flat = groupedViews.flatMap((v) => v.actions);
    return (
      <div className="flex flex-wrap gap-2">
        {flat.map((action) => (
          <ActionButton
            key={action.id}
            action={action}
            onAction={onAction}
            disabled={disabled}
            variant={variant}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {groupedViews.map((view) => (
        <div key={view.group?.id ?? '__ungrouped__'}>
          {view.group && (
            <p className="text-xs text-gray-400 mb-1.5">{view.group.name}</p>
          )}
          <div className="flex flex-wrap gap-2">
            {view.actions.map((action) => (
              <ActionButton
                key={action.id}
                action={action}
                onAction={onAction}
                disabled={disabled}
                variant={variant}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
