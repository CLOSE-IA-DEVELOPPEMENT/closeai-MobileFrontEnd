export type { ConnectionStatus } from './models/connection.type';
export {
  acquireMonitoring,
  getConnectionStatus,
  getNetworkKind,
  isOnline,
  onConnectionChange,
  refreshConnection,
  subscribeConnection,
  type NetworkKind,
} from './services/connectionStore';
export { useConnectionStatus, useNetworkKind } from './viewmodels/useConnectionStatus';
export { ConnectionBadge } from './views/components/ConnectionBadge';
export { ConnectionDot } from './views/components/ConnectionDot';
