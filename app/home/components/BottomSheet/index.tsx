import { Animated, PanResponder, TextInput } from "react-native";
import { BlurView } from "expo-blur";
import type { RefObject, MutableRefObject } from "react";
import type { ParsedIntent } from "@/lib/api/intent";
import type { PlaceResult } from "@/lib/api/places";
import type { RecordingState } from "@/lib/voice";
import { SheetHandle } from "./SheetHandle";
import { NavEtaBar } from "./NavEtaBar";
import { InputRow } from "./InputRow";
import { IdleContent } from "./IdleContent";
import { ConversationContent } from "./ConversationContent";
import { MicSection } from "./MicSection";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../../styles";

interface Props {
  insetsBottom: number;
  sheetTranslateY: Animated.Value;
  navMode: boolean;
  etaTime: string;
  remainingTimeText: string;
  remainingDistanceText: string;
  sheetProgress: Animated.Value;
  panResponder: ReturnType<typeof PanResponder.create>;
  inputHeight: Animated.AnimatedInterpolation<string | number>;
  inputOpacity: Animated.AnimatedInterpolation<string | number>;
  inputRef: RefObject<TextInput | null>;
  chatInput: string;
  setChatInput: (text: string) => void;
  isAnalyzingPrompt: boolean;
  handleChatSubmit: () => void;
  transcript: string;
  parsedIntent: ParsedIntent | null;
  idleContentHeight: Animated.AnimatedInterpolation<string | number>;
  idleContentOpacity: Animated.AnimatedInterpolation<string | number>;
  suggestionIdx: number;
  suggestionOpacity: Animated.Value;
  openConversationInput: () => void;
  conversationContentHeight: Animated.AnimatedInterpolation<string | number>;
  conversationContentOpacity: Animated.AnimatedInterpolation<string | number>;
  intentError: string | null;
  placesError: string | null;
  placeResults: PlaceResult[];
  userLocationRef: MutableRefObject<{ latitude: number; longitude: number } | null>;
  selectPlace: (place: PlaceResult) => void;
  clearConversation: () => void;
  micSectionHeight: Animated.AnimatedInterpolation<string | number>;
  micSectionOpacity: Animated.AnimatedInterpolation<string | number>;
  state: RecordingState;
  errorMessage: string | null;
  handleMicPress: () => void;
  mapMode: boolean;
  exitMapMode: (focusInput?: boolean) => void;
  breatheAnim: Animated.Value;
  breatheSoftAnim: Animated.Value;
  pulseAnim: Animated.Value;
  micBg: string;
}

export function BottomSheet(props: Props) {
  const {
    insetsBottom, sheetTranslateY, navMode, etaTime, remainingTimeText, remainingDistanceText,
    sheetProgress, panResponder,
    inputHeight, inputOpacity, inputRef, chatInput, setChatInput, isAnalyzingPrompt, handleChatSubmit,
    transcript, parsedIntent,
    idleContentHeight, idleContentOpacity, suggestionIdx, suggestionOpacity, openConversationInput,
    conversationContentHeight, conversationContentOpacity, intentError, placesError,
    placeResults, userLocationRef, selectPlace, clearConversation,
    micSectionHeight, micSectionOpacity, state, errorMessage, handleMicPress,
    mapMode, exitMapMode, breatheAnim, breatheSoftAnim, pulseAnim, micBg,
  } = props;

  const styles = useThemedStyles(makeStyles);
  const { theme } = useThemeContext();

  return (
    <Animated.View style={styles.sheetWrapper}>
      <Animated.View style={{ transform: [{ translateY: sheetTranslateY }] }}>
        <BlurView
          intensity={32}
          tint={theme.blurTint}
          style={[styles.sheet, { paddingBottom: insetsBottom + 2 }]}
        >
          <SheetHandle panHandlers={panResponder.panHandlers} />
          {navMode ? (
            <NavEtaBar
              etaTime={etaTime}
              remainingTimeText={remainingTimeText}
              remainingDistanceText={remainingDistanceText}
              sheetProgress={sheetProgress}
            />
          ) : null}
          <InputRow
            inputHeight={inputHeight}
            inputOpacity={inputOpacity}
            inputRef={inputRef}
            chatInput={chatInput}
            setChatInput={setChatInput}
            isAnalyzingPrompt={isAnalyzingPrompt}
            handleChatSubmit={handleChatSubmit}
          />
          <IdleContent
            transcript={transcript}
            parsedIntent={parsedIntent}
            isAnalyzingPrompt={isAnalyzingPrompt}
            idleContentHeight={idleContentHeight}
            idleContentOpacity={idleContentOpacity}
            suggestionIdx={suggestionIdx}
            suggestionOpacity={suggestionOpacity}
            openConversationInput={openConversationInput}
          />
          <ConversationContent
            conversationContentHeight={conversationContentHeight}
            conversationContentOpacity={conversationContentOpacity}
            transcript={transcript}
            parsedIntent={parsedIntent}
            isAnalyzingPrompt={isAnalyzingPrompt}
            intentError={intentError}
            placesError={placesError}
            placeResults={placeResults}
            userLocationRef={userLocationRef}
            selectPlace={selectPlace}
            clearConversation={clearConversation}
          />
          <MicSection
            micSectionHeight={micSectionHeight}
            micSectionOpacity={micSectionOpacity}
            state={state}
            errorMessage={errorMessage}
            handleMicPress={handleMicPress}
            isAnalyzingPrompt={isAnalyzingPrompt}
            mapMode={mapMode}
            exitMapMode={exitMapMode}
            breatheAnim={breatheAnim}
            breatheSoftAnim={breatheSoftAnim}
            pulseAnim={pulseAnim}
            micBg={micBg}
          />
        </BlurView>
      </Animated.View>
    </Animated.View>
  );
}
