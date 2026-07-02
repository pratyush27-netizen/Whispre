import { networkConfig } from "../config/network";

export class WebSocketManager {
  private socket: WebSocket | null = null;
  private isOpen = false;

  connect(
    onMessage: (data: any) => void,
    onOpen?: () => void,
    onClose?: () => void,
  ) {
    this.disconnect();
    console.log("Connecting transcription websocket", networkConfig.websocketUrl);
    this.socket = new WebSocket(networkConfig.websocketUrl);
    this.socket.onopen = () => {
      this.isOpen = true;
      console.log("Transcription websocket connected");
      onOpen?.();
    };
    this.socket.onmessage = (event) => {
      try {
        onMessage(JSON.parse(event.data));
      } catch {
        onMessage(event.data);
      }
    };
    this.socket.onerror = (event) => {
      console.warn("Transcription websocket error", event);
    };
    this.socket.onclose = () => {
      console.log("Transcription websocket closed");
      this.isOpen = false;
      onClose?.();
    };
  }

  sendJson(payload: unknown) {
    if (this.isConnected()) {
      this.socket?.send(JSON.stringify(payload));
      return true;
    }
    console.warn("Transcription websocket is not connected; upload skipped");
    return false;
  }

  sendBinary(data: ArrayBuffer) {
    if (this.isConnected()) {
      this.socket?.send(data);
      return true;
    }
    return false;
  }

  isConnected() {
    return this.isOpen && this.socket?.readyState === WebSocket.OPEN;
  }

  disconnect() {
    this.socket?.close();
    this.socket = null;
    this.isOpen = false;
  }
}

export const webSocketManager = new WebSocketManager();
