import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
} from '@microsoft/signalr';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getStoredSession } from '@/shared/utils/storage';
import { useAuth } from '../auth/AuthContext';

export type SignalRConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'reconnecting';

interface WorkshopSignalRContextValue {
  status: SignalRConnectionStatus;
  hubUrl: string;
  lastEventName: string | null;
  lastEventAt: string | null;
}

const SIGNALR_HUB_URL =
  import.meta.env.VITE_SIGNALR_HUB_URL || 'http://localhost:5000/hubs/workshop';

const WorkshopSignalRContext = createContext<WorkshopSignalRContextValue>({
  status: 'disconnected',
  hubUrl: SIGNALR_HUB_URL,
  lastEventName: null,
  lastEventAt: null,
});

function readPayloadString(payload: unknown, ...keys: string[]): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as Record<string, unknown>;
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

export function WorkshopSignalRProvider({ children }: { children: ReactNode }) {
  const { user, accessToken, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<SignalRConnectionStatus>('disconnected');
  const [lastEventName, setLastEventName] = useState<string | null>(null);
  const [lastEventAt, setLastEventAt] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !accessToken || !user) {
      setStatus('disconnected');
      return;
    }

    let disposed = false;
    setStatus('connecting');

    const connection: HubConnection = new HubConnectionBuilder()
      .withUrl(SIGNALR_HUB_URL, {
        accessTokenFactory: () => getStoredSession()?.accessToken ?? accessToken,
      })
      .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
      .configureLogging(LogLevel.Warning)
      .build();

    const markEvent = (eventName: string) => {
      if (disposed) return;
      setLastEventName(eventName);
      setLastEventAt(new Date().toISOString());
    };

    const invalidateAllWorkshopViews = () => {
      void queryClient.invalidateQueries({ queryKey: ['erp'] });
    };

    connection.onreconnecting(() => {
      if (!disposed) setStatus('reconnecting');
    });

    connection.onreconnected(() => {
      if (!disposed) {
        setStatus('connected');
        invalidateAllWorkshopViews();
      }
    });

    connection.onclose(() => {
      if (!disposed) setStatus('disconnected');
    });

    // 1. QuoteApprovedByCustomer -> Admin, ServiceAdvisor, WarehouseKeeper
    connection.on('QuoteApprovedByCustomer', (payload: unknown) => {
      markEvent('QuoteApprovedByCustomer');
      const roNumber = readPayloadString(payload, 'roNumber', 'RoNumber') ?? 'RO';
      const plate = readPayloadString(payload, 'displayPlate', 'DisplayPlate');
      toast.success(
        `Khách hàng đã duyệt báo giá ${roNumber}${plate ? ` (${plate})` : ''}!`,
      );
      invalidateAllWorkshopViews();
    });

    // 2. PartShortageDetected -> Admin, ServiceAdvisor, WarehouseKeeper
    connection.on('PartShortageDetected', (payload: unknown) => {
      markEvent('PartShortageDetected');
      const roNumber = readPayloadString(payload, 'roNumber', 'RoNumber') ?? 'RO';
      const itemName = readPayloadString(payload, 'itemName', 'ItemName', 'partName');
      toast.warning(
        `Cảnh báo thiếu phụ tùng trên ${roNumber}${itemName ? `: ${itemName}` : ''}`,
      );
      invalidateAllWorkshopViews();
    });

    // 3. KanbanUpdated -> Admin, ServiceAdvisor, WarehouseKeeper
    connection.on('KanbanUpdated', () => {
      markEvent('KanbanUpdated');
      invalidateAllWorkshopViews();
    });

    // 4. PartsReadyForBay -> ServiceAdvisor, user:{technicianId}
    connection.on('PartsReadyForBay', (payload: unknown) => {
      markEvent('PartsReadyForBay');
      const roNumber = readPayloadString(payload, 'roNumber', 'RoNumber') ?? 'RO';
      const bayName = readPayloadString(payload, 'serviceBayName', 'ServiceBayName');
      toast.success(
        `Phụ tùng đã sẵn sàng cho ${roNumber}${bayName ? ` (${bayName})` : ''}!`,
      );
      invalidateAllWorkshopViews();
    });

    // 5. TechnicianTaskChanged -> Admin, ServiceAdvisor
    connection.on('TechnicianTaskChanged', (payload: unknown) => {
      markEvent('TechnicianTaskChanged');
      const roNumber = readPayloadString(payload, 'roNumber', 'RoNumber') ?? 'RO';
      const itemName = readPayloadString(payload, 'itemName', 'ItemName');
      const taskStatus = readPayloadString(payload, 'laborTaskStatus', 'LaborTaskStatus');
      toast.info(
        `Cập nhật tiến độ thợ (${roNumber})${itemName ? `: ${itemName}` : ''}${taskStatus ? ` · ${taskStatus}` : ''}`,
      );
      invalidateAllWorkshopViews();
    });

    connection
      .start()
      .then(() => {
        if (disposed) {
          if (connection.state !== HubConnectionState.Disconnected) {
            void connection.stop();
          }
          return;
        }
        setStatus('connected');
      })
      .catch(() => {
        if (!disposed) {
          setStatus('disconnected');
        }
      });

    return () => {
      disposed = true;
      void connection.stop();
    };
  }, [isAuthenticated, accessToken, user, queryClient]);

  const value = useMemo<WorkshopSignalRContextValue>(
    () => ({
      status,
      hubUrl: SIGNALR_HUB_URL,
      lastEventName,
      lastEventAt,
    }),
    [status, lastEventName, lastEventAt],
  );

  return (
    <WorkshopSignalRContext.Provider value={value}>
      {children}
    </WorkshopSignalRContext.Provider>
  );
}

export function useWorkshopSignalR(): WorkshopSignalRContextValue {
  return useContext(WorkshopSignalRContext);
}
