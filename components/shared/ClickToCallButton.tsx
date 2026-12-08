"use client";

import { useState } from "react";
import { CALLING_PROVIDER_LABELS } from "@/constants";
import { useCallingConnectionsQuery } from "@/hooks";
import { toast } from "@/lib";
import { useDialerStore } from "@/stores";
import type { CallingProvider, EntityType } from "@/types";
import { Button, Icon, Tooltip } from "@/components/ui";

interface ClickToCallButtonProps {
  entityType: EntityType;
  entityId: string;
  entityName: string;
  phoneNumber: string;
  compact?: boolean;
}

export function ClickToCallButton({
  entityType,
  entityId,
  entityName,
  phoneNumber,
  compact = false,
}: ClickToCallButtonProps) {
  const { data: connections = [] } = useCallingConnectionsQuery();
  const { startCall } = useDialerStore();
  const [provider] = useState<CallingProvider>(() => {
    const active = connections.find((c) => c.connected);
    return active?.provider ?? "ZOOM_PHONE";
  });

  const handleCall = (e: React.MouseEvent) => {
    e.stopPropagation();
    startCall({ entityType, entityId, entityName, phoneNumber, provider });
    toast.info(`Dialing ${entityName} via ${CALLING_PROVIDER_LABELS[provider]}...`);
  };

  if (compact) {
    return (
      <Tooltip content={`Call ${entityName} (${phoneNumber})`}>
        <button
          type="button"
          onClick={handleCall}
          aria-label={`Call ${entityName}`}
          className="grid size-10 shrink-0 place-items-center rounded-full border border-lime-ring/50 bg-lime text-ink transition-transform hover:scale-105 hover:bg-lime-hover"
        >
          <Icon name="phone-call" size={16} />
        </button>
      </Tooltip>
    );
  }

  return (
    <Button variant="lime" size="sm" onClick={handleCall}>
      <Icon name="phone-call" size={15} />
      <span>Call</span>
    </Button>
  );
}
