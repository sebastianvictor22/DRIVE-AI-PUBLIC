import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { apiRequest } from "@/lib/api/request";
import { checkAndTrackUsage } from "@/lib/api/usageTracker";

type TranscriptionResponse = {
  transcript?: string;
  error?: string;
};

function getAudioContentType(uri: string) {
  if (uri.endsWith(".wav")) return "audio/wav";
  if (uri.endsWith(".3gp")) return "audio/3gpp";
  if (uri.endsWith(".webm")) return "audio/webm";
  return "application/octet-stream";
}

function getAudioFormat(uri: string) {
  if (uri.endsWith(".wav")) return "wav";
  if (uri.endsWith(".3gp")) return "amr";
  if (uri.endsWith(".webm")) return "webm_opus";
  return "unknown";
}

export async function transcribeAudio(uri: string): Promise<string> {
  await checkAndTrackUsage("transcription");

  return apiRequest("transcription", async () => {
    const formData = new FormData();
    const fileName = uri.split("/").pop() ?? "recording.wav";

    formData.append("audio", {
      uri,
      name: fileName,
      type: getAudioContentType(uri),
    } as unknown as Blob);
    formData.append("format", getAudioFormat(uri));

    const { data, error } = await supabase.functions.invoke<TranscriptionResponse>(
      "transcribe-audio",
      { body: formData },
    );

    if (error) {
      if (error instanceof FunctionsHttpError) {
        const details = await error.context.clone().json().catch(() => null);
        const message =
          typeof details?.error === "string"
            ? details.error
            : `Transcription failed with HTTP ${error.context.status}.`;
        throw new Error(message);
      }
      throw new Error(error.message);
    }

    if (!data?.transcript) {
      throw new Error(data?.error ?? "No transcript returned.");
    }

    return data.transcript;
  });
}
