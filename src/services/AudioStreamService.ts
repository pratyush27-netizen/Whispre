import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";
import { NativeEventEmitter, NativeModules } from "react-native";

type PCMChunkHandler = (chunk: ArrayBuffer | number[] | string) => void;
export type RecordingUpload = {
  data: string;
  format: "m4a" | "pcm16";
};

type LiveAudioStreamType = {
  addListener: (eventName: string) => void;
  configure: (config: {
    sampleRate: number;
    channels: number;
    bitsPerSample: number;
    format: "pcm16" | "pcm32";
  }) => Promise<void>;
  removeListeners: (count: number) => void;
  start: () => Promise<void>;
  stop: () => Promise<void>;
};

const { LiveAudioStream } = NativeModules as {
  LiveAudioStream?: LiveAudioStreamType;
};
const nativeEmitter = LiveAudioStream
  ? new NativeEventEmitter(LiveAudioStream)
  : null;

export class AudioStreamService {
  private static instance: AudioStreamService;
  private initialized = false;
  private isRecording = false;
  private isPaused = false;
  private chunkHandler: PCMChunkHandler | null = null;
  private fallbackRecording: Audio.Recording | null = null;
  private subscription: any = null;
  private operation: Promise<unknown> = Promise.resolve();

  private constructor() {}

  public static getInstance() {
    if (!AudioStreamService.instance) {
      AudioStreamService.instance = new AudioStreamService();
    }
    return AudioStreamService.instance;
  }

  public async init() {
    if (!LiveAudioStream) {
      this.initialized = true;
      return this;
    }

    if (this.initialized) {
      return this;
    }

    await LiveAudioStream.configure({
      sampleRate: 16000,
      channels: 1,
      bitsPerSample: 16,
      format: "pcm16",
    });

    this.initialized = true;
    return this;
  }

  public onPCMChunk(handler: PCMChunkHandler) {
    this.chunkHandler = handler;
  }

  public async start() {
    return this.enqueueOperation(async () => {
      await this.startNow();
    });
  }

  public async stop() {
    return this.enqueueOperation(async () => {
      return this.stopNow();
    });
  }

  public async pause() {
    return this.enqueueOperation(async () => {
      return this.pauseNow();
    });
  }

  public async resume() {
    return this.enqueueOperation(async () => {
      return this.resumeNow();
    });
  }

  private enqueueOperation<T>(operation: () => Promise<T>) {
    const nextOperation = this.operation.catch(() => {}).then(operation);
    this.operation = nextOperation.catch(() => {});
    return nextOperation;
  }

  private async startNow() {
    if (this.isRecording) {
      return;
    }

    if (!LiveAudioStream) {
      await this.startFallbackRecording();
      return;
    }

    if (!this.initialized) {
      await this.init();
    }

    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }

    if (nativeEmitter) {
      this.subscription = nativeEmitter.addListener("PCMChunk", (event) => {
        const payload = event?.data;
        if (payload && this.chunkHandler) {
          this.chunkHandler(payload);
        }
      });
    }

    await LiveAudioStream.start();
    this.isRecording = true;
    this.isPaused = false;
  }

  private async stopNow(): Promise<RecordingUpload | null> {
    if (!LiveAudioStream) {
      return this.stopFallbackRecording();
    }

    if (this.isRecording) {
      await LiveAudioStream.stop();
      this.isRecording = false;
      this.isPaused = false;
    }

    this.cleanupListener();
    return null;
  }

  private async pauseNow() {
    if (!this.isRecording || this.isPaused) {
      return true;
    }

    if (!LiveAudioStream) {
      await this.fallbackRecording?.pauseAsync();
      this.isPaused = true;
      return true;
    }

    return false;
  }

  private async resumeNow() {
    if (!this.isRecording || !this.isPaused) {
      return true;
    }

    if (!LiveAudioStream) {
      await this.fallbackRecording?.startAsync();
      this.isPaused = false;
      return true;
    }

    return false;
  }

  private async startFallbackRecording() {
    const permission = await Audio.requestPermissionsAsync();
    if (!permission.granted) {
      throw new Error("Microphone permission was not granted.");
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });

    const { recording } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY,
    );

    this.fallbackRecording = recording;
    this.isRecording = true;
    this.isPaused = false;
  }

  private async stopFallbackRecording(): Promise<RecordingUpload | null> {
    const recording = this.fallbackRecording;
    this.fallbackRecording = null;

    if (!recording) {
      this.isRecording = false;
      this.isPaused = false;
      this.cleanupListener();
      return null;
    }

    await recording.stopAndUnloadAsync();
    this.isRecording = false;
    this.isPaused = false;
    this.cleanupListener();

    const uri = recording.getURI();
    if (!uri) {
      return null;
    }

    const data = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return { data, format: "m4a" };
  }

  private cleanupListener() {
    if (this.subscription) {
      this.subscription.remove();
      this.subscription = null;
    }
    this.chunkHandler = null;
  }
}

export const audioStreamService = AudioStreamService.getInstance();
