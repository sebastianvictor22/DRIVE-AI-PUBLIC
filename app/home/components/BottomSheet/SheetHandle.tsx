import { PanResponder, View } from "react-native";
import { useThemedStyles } from "@/lib/contexts/ThemeContext";
import { makeStyles } from "../../styles";

interface Props {
  panHandlers: ReturnType<typeof PanResponder.create>["panHandlers"];
}

export function SheetHandle({ panHandlers }: Props) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.handleRow} {...panHandlers}>
      <View style={styles.handle} />
    </View>
  );
}
