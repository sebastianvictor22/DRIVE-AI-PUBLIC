import { useEffect, useRef, useState } from "react";
import {
  AudioModule,
  AudioQuality,
  IOSOutputFormat,
  RecordingOptions,
  setAudioModeAsync,
  useAudioRecorder,
} from "expo-audio";
import { transcribeAudio } from "@/lib/api/transcription";

export type RecordingState = "idle" | "recording" | "processing" | "error";

const SPEECH_RECORDING_OPTIONS: RecordingOptions = {
  extension: ".wav",
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 256000,
  android: {
    extension: ".3gp",
    sampleRate: 8000,
    outputFormat: "3gp",
    audioEncoder: "amr_nb",
  },
  ios: {
    extension: ".wav",
    sampleRate: 16000,
    outputFormat: IOSOutputFormat.LINEARPCM,
    audioQuality: AudioQuality.HIGH,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: {
    mimeType: "audio/webm",
    bitsPerSecond: 128000,
  },
};

export function useVoiceRecorder(onTranscript: (text: string) => void) {
  const recorder = useAudioRecorder(SPEECH_RECORDING_OPTIONS);
  const [state, setState] = useState<RecordingState>("idle");
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const stateRef = useRef<RecordingState>("idle");
  const isStartingRef = useRef(false);
  const stopAfterStartRef = useRef(false);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  function setRecorderState(nextState: RecordingState) {
    stateRef.current = nextState;
    setState(nextState);
  }

  function getErrorMessage(error: unknown) {
    if (error instanceof Error) return error.message;
    return "Unknown voice error.";
  }

  function setRecorderError(error: unknown) {
    const message = getErrorMessage(error);
    console.warn("[DriveAI voice]", message, error);
    setErrorMessage(message);
    setRecorderState("error");
    setTimeout(() => setRecorderState("idle"), 4000);
  }

  useEffect(() => {
    AudioModule.requestRecordingPermissionsAsync().then((result) => {
      setPermissionGranted(result.granted);
    });
  }, []);

  async function startRecording() {
    if (isStartingRef.current) {
      return;
    }

    if (stateRef.current === "recording" || stateRef.current === "processing") {
      return;
    }

    isStartingRef.current = true;
    stopAfterStartRef.current = false;
    setErrorMessage(null);

    if (!permissionGranted) {
      const result = await AudioModule.requestRecordingPermissionsAsync();
      setPermissionGranted(result.granted);
      if (!result.granted) {
        isStartingRef.current = false;
        setErrorMessage("Microphone permission was denied.");
        return;
      }
    }

    try {
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setRecorderState("recording");

      if (stopAfterStartRef.current) {
        stopAfterStartRef.current = false;
        await stopRecording();
      }
    } catch (error) {
      setRecorderError(error);
    } finally {
      isStartingRef.current = false;
    }
  }

  async function stopRecording() {
    if (isStartingRef.current && stateRef.current !== "recording") {
      stopAfterStartRef.current = true;
      return;
    }

    if (stateRef.current !== "recording") {
      return;
    }

    setRecorderState("processing");

    try {
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) {
        setRecorderError(new Error("Recording finished without an audio file."));
        return;
      }
      const transcript = await transcribeAudio(uri);
      onTranscriptRef.current(transcript);
      setRecorderState("idle");
    } catch (error) {
      setRecorderError(error);
    }
  }

  async function handleMicPress() {
    if (isStartingRef.current) {
      stopAfterStartRef.current = true;
      return;
    }

    if (stateRef.current === "recording") {
      await stopRecording();
    } else if (stateRef.current === "idle" || stateRef.current === "error") {
      await startRecording();
    }
  }

  return {
    state,
    permissionGranted,
    errorMessage,
    startRecording,
    stopRecording,
    handleMicPress,
  };
}
