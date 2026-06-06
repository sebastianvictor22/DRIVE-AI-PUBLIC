import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.functions.invoke("delete-account", { body: {} });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const details = await error.context.clone().json().catch(() => null);
      throw new Error(
        typeof details?.error === "string" ? details.error : "Account deletion failed.",
      );
    }
    throw new Error(error.message);
  }
}
