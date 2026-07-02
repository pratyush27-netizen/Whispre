import { networkConfig } from "../config/network";

export class MCPClientService {
  private socket: WebSocket | null = null;

  connect() {
    this.socket = new WebSocket(networkConfig.websocketUrl);
  }

  sendBinary(data: ArrayBuffer) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(data);
    }
  }

  disconnect() {
    this.socket?.close();
    this.socket = null;
  }
}

export const mcpClientService = new MCPClientService();
