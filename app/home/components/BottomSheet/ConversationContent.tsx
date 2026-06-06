import { Animated, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { MutableRefObject } from "react";
import type { ParsedIntent } from "@/lib/api/intent";
import type { PlaceResult } from "@/lib/api/places";
import { formatDistance } from "../../utils";
import { useThemeContext, useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../../styles";

interface Props {
  conversationContentHeight: Animated.AnimatedInterpolation<string | number>;
  conversationContentOpacity: Animated.AnimatedInterpolation<string | number>;
  transcript: string;
  parsedIntent: ParsedIntent | null;
  isAnalyzingPrompt: boolean;
  intentError: string | null;
  placesError: string | null;
  placeResults: PlaceResult[];
  userLocationRef: MutableRefObject<{ latitude: number; longitude: number } | null>;
  selectPlace: (place: PlaceResult) => void;
  clearConversation: () => void;
}

export function ConversationContent({
  conversationContentHeight, conversationContentOpacity, transcript, parsedIntent,
  isAnalyzingPrompt, intentError, placesError, placeResults, userLocationRef,
  selectPlace, clearConversation,
}: Props) {
  const styles = useThemedStyles(makeStyles);
  const { theme } = useThemeContext();

  if (!transcript && !parsedIntent && !isAnalyzingPrompt && placeResults.length === 0 && !intentError && !placesError) return null;
  return (
    <Animated.View style={{ height: conversationContentHeight, opacity: conversationContentOpacity, overflow: "hidden", width: "100%", gap: 10 }}>
      {transcript && placeResults.length === 0 ? (
        <View style={styles.transcriptCard}>
          <View style={styles.userPromptBubble}>
            <Text style={styles.userPromptText}>{transcript}</Text>
          </View>
          <Pressable onPress={clearConversation} hitSlop={10} style={styles.clearBtn}>
            <Ionicons name="close-circle" size={20} color={theme.muted} />
          </Pressable>
        </View>
      ) : null}

      {placeResults.length > 0 ? (
        <Pressable onPress={clearConversation} hitSlop={8} style={styles.clearResultsBtn}>
          <Ionicons name="close-circle" size={18} color={theme.muted} />
          <Text style={styles.clearResultsText}>Clear</Text>
        </Pressable>
      ) : null}

      {isAnalyzingPrompt ? (
        <View style={styles.thinkingBar}>
          <Ionicons name="sparkles" size={16} color={theme.accent} />
          <View style={styles.thinkingTextColumn}>
            <Text style={styles.thinkingTitle}>DriveAI is thinking</Text>
            <Text style={styles.thinkingSubtitle}>Analyzing your prompt and preparing a response</Text>
          </View>
        </View>
      ) : null}

      {!isAnalyzingPrompt && parsedIntent ? (
        <View style={styles.intentCard}>
          <View style={styles.intentCardHeader}>
            <Ionicons name="sparkles" size={14} color={theme.accent} />
            <Text style={styles.intentCardLabel}>{parsedIntent.action.replace(/_/g, " ")}</Text>
          </View>
          <Text style={styles.intentResponse}>{parsedIntent.spoken_response}</Text>
          {parsedIntent.query ? <Text style={styles.intentQuery}>"{parsedIntent.query}"</Text> : null}
        </View>
      ) : null}

      {!isAnalyzingPrompt && placeResults.length > 0 ? (
        <ScrollView
          style={styles.placeList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          {placeResults.slice(0, 5).map((place) => (
            <Pressable
              key={place.id}
              onPress={() => selectPlace(place)}
              style={({ pressed }) => [styles.placeRow, pressed && styles.placeRowPressed]}
            >
              <View style={styles.placeRowIcon}>
                <Ionicons name="navigate-outline" size={16} color={theme.accent} />
              </View>
              <View style={styles.placeRowInfo}>
                <Text style={styles.placeRowName} numberOfLines={2}>{place.name}</Text>
                <Text style={styles.placeRowAddress} numberOfLines={1}>{place.address}</Text>
                {userLocationRef.current ? (
                  <Text style={styles.placeRowDist}>
                    {formatDistance(
                      userLocationRef.current.latitude,
                      userLocationRef.current.longitude,
                      place.latitude,
                      place.longitude,
                    )}
                  </Text>
                ) : null}
              </View>
              {place.rating != null ? (
                <View style={styles.placeRowRating}>
                  <Ionicons name="star" size={11} color="#FBBF24" />
                  <Text style={styles.placeRowRatingText}>{place.rating.toFixed(1)}</Text>
                </View>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {!isAnalyzingPrompt && parsedIntent && placesError ? (
        <View style={styles.voiceErrorBar}>
          <Ionicons name="location-outline" size={15} color={theme.danger} />
          <Text style={styles.voiceErrorText}>{placesError}</Text>
        </View>
      ) : null}

      {!isAnalyzingPrompt && intentError ? (
        <View style={styles.voiceErrorBar}>
          <Ionicons name="warning" size={15} color={theme.danger} />
          <Text style={styles.voiceErrorText}>{intentError}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
}
