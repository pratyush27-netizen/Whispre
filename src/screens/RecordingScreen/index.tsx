import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "expo-router";
import {
  Alert,
  Animated,
  Modal,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { AnimatedPressable } from "../../components/atoms/AnimatedPressable";
import { MascotOwl } from "../../components/atoms/MascotOwl";
import { DynamicWaveform } from "../../components/molecules/DynamicWaveform";
import { audioStreamService } from "../../services/AudioStreamService";
import type { RecordingUpload } from "../../services/AudioStreamService";
import { transcriptionJobService } from "../../services/TranscriptionJobService";
import { useDiaryStore } from "../../store/useDiaryStore";
import { colors } from "../../theme/colors";

function bytesToBase64(bytes: number[]) {
  let binary = "";

  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }

  return btoa(binary);
}

function chunkToBytes(chunk: ArrayBuffer | number[] | string) {
  if (typeof chunk === "string") {
    const binary = atob(chunk);
    return Array.from(binary, (character) => character.charCodeAt(0));
  }

  return Array.isArray(chunk) ? chunk : Array.from(new Uint8Array(chunk));
}

export function RecordingScreen() {
  const router = useRouter();
  const {
    stopRecording,
    addEntry,
    partialTranscript,
    partialTranslation,
    completeEntry,
    failEntry,
  } = useDiaryStore();
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hasStopped, setHasStopped] = useState(false);
  const [isStopping, setIsStopping] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavedModalVisible, setIsSavedModalVisible] = useState(false);
  const [processingMessage, setProcessingMessage] = useState("");
  const isCompletingRef = useRef(false);
  const audioBytesRef = useRef<number[]>([]);
  const recordingUploadRef = useRef<RecordingUpload | true | null>(null);
  const actionPanelAnimation = useRef(new Animated.Value(0)).current;
  const savedModalScale = useRef(new Animated.Value(0.88)).current;
  const savedModalOpacity = useRef(new Animated.Value(0)).current;
  const savedIconFloat = useRef(new Animated.Value(0)).current;
  const latestTranscriptRef = useRef("");
  const latestTranslationRef = useRef("");

  useEffect(() => {
    latestTranscriptRef.current = partialTranscript;
  }, [partialTranscript]);

  useEffect(() => {
    latestTranslationRef.current = partialTranslation;
  }, [partialTranslation]);

  useEffect(() => {
    let isMounted = true;

    async function beginStream() {
      try {
        await audioStreamService.init();
        if (!isMounted) {
          return;
        }

        audioStreamService.onPCMChunk((chunk) => {
          audioBytesRef.current.push(...chunkToBytes(chunk));
        });
        await audioStreamService.start();

        if (isMounted) {
          setIsActive(true);
        }
      } catch (error) {
        console.warn("Unable to start audio recording", error);
        if (isMounted) {
          setIsActive(false);
        }
      }
    }

    beginStream();

    return () => {
      isMounted = false;
      void audioStreamService.stop();
    };
  }, []);

  useEffect(() => {
    if (!isActive) {
      return;
    }

    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [isActive]);

  const timerText = useMemo(() => {
    const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    return `${minutes}:${secs}`;
  }, [seconds]);

  const revealActionPanel = () => {
    Animated.spring(actionPanelAnimation, {
      toValue: 1,
      damping: 16,
      stiffness: 140,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  };

  const showSavedModal = () => {
    setIsSavedModalVisible(true);
    savedModalScale.setValue(0.88);
    savedModalOpacity.setValue(0);
    savedIconFloat.setValue(0);

    Animated.parallel([
      Animated.spring(savedModalScale, {
        toValue: 1,
        damping: 14,
        stiffness: 160,
        useNativeDriver: true,
      }),
      Animated.timing(savedModalOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(savedIconFloat, {
            toValue: 1,
            duration: 900,
            useNativeDriver: true,
          }),
          Animated.timing(savedIconFloat, {
            toValue: 0,
            duration: 900,
            useNativeDriver: true,
          }),
        ]),
      ),
    ]).start();
  };

  const stopCurrentRecording = async () => {
    if (isCompletingRef.current) {
      return false;
    }

    isCompletingRef.current = true;
    setIsStopping(true);
    setProcessingMessage("Stopping recording...");
    setIsActive(false);
    setIsPaused(false);
    const recordingUpload = await audioStreamService.stop();
    if (!recordingUpload && audioBytesRef.current.length > 0) {
      const audioUpload: RecordingUpload = {
        data: bytesToBase64(audioBytesRef.current),
        format: "pcm16",
      };
      audioBytesRef.current = [];
      stopRecording();
      return audioUpload;
    }
    stopRecording();
    return recordingUpload ?? true;
  };

  const handlePauseToggle = async () => {
    if (hasStopped || isStopping || isSaving) {
      return;
    }

    try {
      if (isPaused) {
        const didResume = await audioStreamService.resume();
        if (!didResume) {
          Alert.alert("Pause unavailable", "This recording engine cannot resume.");
          return;
        }

        setIsPaused(false);
        setIsActive(true);
        setProcessingMessage("");
        return;
      }

      const didPause = await audioStreamService.pause();
      if (!didPause) {
        Alert.alert("Pause unavailable", "This recording engine cannot pause.");
        return;
      }

      setIsPaused(true);
      setIsActive(false);
      setProcessingMessage("Recording paused.");
    } catch (error) {
      console.warn("Unable to pause or resume recording", error);
      Alert.alert("Recording error", "Could not update the recording state.");
    }
  };

  const handleStop = async () => {
    const didStop = await stopCurrentRecording();
    if (!didStop) {
      return;
    }

    recordingUploadRef.current = didStop;
    setHasStopped(true);
    setIsStopping(false);
    setProcessingMessage("Recording stopped. Save it or delete it.");
    revealActionPanel();
  };

  const handleSave = async () => {
    if (isSaving) {
      return;
    }

    const recordingUpload = recordingUploadRef.current;
    if (!recordingUpload) {
      Alert.alert("Recording missing", "There is no stopped recording to save.");
      return;
    }

    setIsSaving(true);
    setProcessingMessage("");
    const entryId = String(Date.now());
    const date = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const transcription = latestTranscriptRef.current.trim();
    addEntry({
      id: entryId,
      date,
      transcription: transcription || "",
      translation: latestTranslationRef.current.trim() || undefined,
      AI_summary:
        transcription
          ? "A reflective journal entry created during a calm recording session."
          : "Your recording was saved and is being transcribed.",
      mood: "calm",
      status: transcription ? "completed" : "processing",
    });
    showSavedModal();

    if (recordingUpload !== true) {
      transcriptionJobService.start(entryId, recordingUpload);
      return;
    }

    if (transcription) {
      completeEntry(entryId, {
        transcription,
        translation: latestTranslationRef.current.trim() || undefined,
        AI_summary:
          "A reflective journal entry created during a calm recording session.",
      });
      return;
    }

    failEntry(entryId, "No audio upload was available for transcription.");
  };

  const handleDelete = async () => {
    recordingUploadRef.current = null;
    router.replace("/");
  };

  const handleSavedModalClose = () => {
    setIsSavedModalVisible(false);
    router.replace("/");
  };

  const actionPanelStyle = {
    opacity: actionPanelAnimation,
    transform: [
      {
        translateY: actionPanelAnimation.interpolate({
          inputRange: [0, 1],
          outputRange: [28, 0],
        }),
      },
      {
        scale: actionPanelAnimation.interpolate({
          inputRange: [0, 1],
          outputRange: [0.96, 1],
        }),
      },
    ],
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <MascotOwl mode="recording" size={66} />
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Recording</Text>
          <Text style={styles.subtext}>
            Speak at your pace. This space is listening.
          </Text>
        </View>
      </View>

      <View style={styles.waveformWrapper}>
        <DynamicWaveform isActive={isActive} isPaused={isPaused} />
      </View>

      <Text style={styles.timer}>{timerText}</Text>
      <Text style={styles.partialTranscript}>
        {partialTranscript || "Speak freely. The stream is warm and waiting."}
      </Text>
      {partialTranslation ? (
        <Text style={styles.translation}>{partialTranslation}</Text>
      ) : null}
      {processingMessage ? (
        <Text style={styles.processing}>{processingMessage}</Text>
      ) : null}

      {hasStopped ? (
        <Animated.View style={[styles.postStopPanel, actionPanelStyle]}>
          <Text style={styles.postStopTitle}>Keep this entry?</Text>
          <Text style={styles.postStopSubtitle}>
            Save will transcribe it and add it to your diary.
          </Text>
          <View style={styles.controls}>
            <AnimatedPressable
              style={[
                styles.controlButton,
                styles.deleteButton,
                isSaving && styles.disabledButton,
              ]}
              onPress={handleDelete}
              disabled={isSaving}
            >
              <Text style={[styles.controlText, styles.deleteText]}>Delete</Text>
            </AnimatedPressable>
            <AnimatedPressable
              style={[
                styles.controlButton,
                styles.saveButton,
                isSaving && styles.disabledButton,
              ]}
              onPress={handleSave}
              disabled={isSaving}
            >
              <Text style={styles.controlText}>
                {isSaving ? "Saving..." : "Save"}
              </Text>
            </AnimatedPressable>
          </View>
        </Animated.View>
      ) : (
        <View style={styles.controls}>
          <AnimatedPressable
            style={[
              styles.controlButton,
              styles.pauseButton,
              isStopping && styles.disabledButton,
            ]}
            onPress={handlePauseToggle}
            disabled={isStopping}
          >
            <Text style={[styles.controlText, styles.pauseText]}>
              {isPaused ? "Resume" : "Pause"}
            </Text>
          </AnimatedPressable>
          <AnimatedPressable
            style={[
              styles.controlButton,
              styles.stopButton,
              isStopping && styles.disabledButton,
            ]}
            onPress={handleStop}
            disabled={isStopping}
          >
            <Text style={styles.controlText}>
              {isStopping ? "Stopping..." : "Stop"}
            </Text>
          </AnimatedPressable>
        </View>
      )}
      <Modal visible={isSavedModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <Animated.View
            style={[
              styles.savedModal,
              {
                opacity: savedModalOpacity,
                transform: [{ scale: savedModalScale }],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.savedIcon,
                {
                  transform: [
                    {
                      translateY: savedIconFloat.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -8],
                      }),
                    },
                  ],
                },
              ]}
            >
              <View style={styles.savedBook}>
                <View style={styles.savedBookBand} />
                <Text style={styles.savedCheck}>✓</Text>
              </View>
            </Animated.View>
            <Text style={styles.savedTitle}>Successfully saved</Text>
            <Text style={styles.savedSubtitle}>
              Your diary entry is safe. We are transcribing it in the background.
            </Text>
            <AnimatedPressable style={styles.savedButton} onPress={handleSavedModalClose}>
              <Text style={styles.savedButtonText}>View Home</Text>
            </AnimatedPressable>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    paddingTop: 72,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 28,
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    color: colors.primary,
    fontSize: 34,
    fontWeight: "900",
    marginBottom: 8,
  },
  subtext: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 22,
  },
  waveformWrapper: {
    flex: 1,
    justifyContent: "center",
  },
  timer: {
    color: colors.primary,
    fontSize: 42,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 16,
  },
  partialTranscript: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginTop: 20,
  },
  translation: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 22,
    textAlign: "center",
    marginTop: 12,
  },
  processing: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
    marginTop: 12,
  },
  controls: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 40,
    marginTop: 18,
  },
  controlButton: {
    flex: 1,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
  },
  postStopPanel: {
    backgroundColor: colors.card,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 26,
    padding: 18,
  },
  postStopTitle: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
  },
  postStopSubtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 8,
    textAlign: "center",
  },
  pauseButton: {
    backgroundColor: "#F7C873",
    marginRight: 12,
  },
  pauseText: {
    color: colors.primary,
  },
  stopButton: {
    backgroundColor: colors.recording,
  },
  deleteButton: {
    backgroundColor: "#2C3E50",
    marginRight: 12,
  },
  deleteText: {
    color: colors.card,
  },
  saveButton: {
    backgroundColor: colors.accent,
  },
  disabledButton: {
    opacity: 0.55,
  },
  controlText: {
    color: colors.card,
    fontSize: 16,
    fontWeight: "700",
  },
  modalBackdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0A2540AA",
    padding: 24,
  },
  savedModal: {
    width: "100%",
    maxWidth: 340,
    alignItems: "center",
    borderRadius: 30,
    backgroundColor: colors.secondary,
    paddingHorizontal: 26,
    paddingVertical: 30,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 16 },
    elevation: 12,
  },
  savedIcon: {
    width: 112,
    height: 112,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  savedBook: {
    width: 82,
    height: 96,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 18,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  savedBookBand: {
    position: "absolute",
    left: 12,
    top: 0,
    bottom: 0,
    width: 8,
    backgroundColor: "#00365C",
  },
  savedCheck: {
    color: colors.card,
    fontSize: 42,
    fontWeight: "900",
  },
  savedTitle: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
  },
  savedSubtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
    textAlign: "center",
  },
  savedButton: {
    minWidth: 160,
    alignItems: "center",
    borderRadius: 18,
    backgroundColor: colors.primary,
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  savedButtonText: {
    color: colors.card,
    fontSize: 15,
    fontWeight: "800",
  },
});
