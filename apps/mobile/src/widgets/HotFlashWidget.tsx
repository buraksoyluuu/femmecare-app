import { Button, HStack, Text, VStack } from '@expo/ui/swift-ui';
import { buttonStyle, containerBackground, font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

/**
 * PM6 kilit ekranı / ana ekran widget'ı (iOS 17+): uygulamayı açmadan "🔥 +1" sıcak basması kaydı.
 * Basışlar widget'ta "pending" listesinde saklanır; uygulama açılınca peri_events'e yazılır (syncHotFlashWidget).
 * Not: 'widget' bileşeni izole çalışır — içeride import, hook ya da modül sabiti kullanılamaz.
 */
export type HotFlashWidgetProps = {
  count: number;
  day: string; // yerel YYYY-MM-DD
  pending: string[]; // ISO zamanlar
  iconOnly: boolean;
  labelHot: string;
  labelToday: string;
};

const HotFlashWidget = (props: HotFlashWidgetProps, env: WidgetEnvironment) => {
  'widget';
  const plusOne = () => {
    const d = new Date();
    const pad = (n: number) => (n < 10 ? '0' + n : '' + n);
    const today = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const base = props.day === today ? props.count : 0;
    return { ...props, day: today, count: base + 1, pending: [...(props.pending || []), d.toISOString()].slice(-20) };
  };
  const shown = props.count;
  const hot = props.iconOnly ? '🔥' : '🔥 ' + props.labelHot;

  if (env.widgetFamily === 'accessoryCircular') {
    return (
      <VStack modifiers={[containerBackground('clear', 'widget')]}>
        <Button target="plusOne" onPress={plusOne} modifiers={[buttonStyle('plain')]}>
          <VStack>
            <Text modifiers={[font({ size: 16, weight: 'bold' })]}>🔥+1</Text>
            <Text modifiers={[font({ size: 12 })]}>{String(shown)}</Text>
          </VStack>
        </Button>
      </VStack>
    );
  }

  if (env.widgetFamily === 'accessoryRectangular') {
    return (
      <HStack modifiers={[containerBackground('clear', 'widget')]}>
        <Button target="plusOne" onPress={plusOne} modifiers={[buttonStyle('plain')]}>
          <Text modifiers={[font({ size: 15, weight: 'bold' })]}>{props.iconOnly ? '🔥 +1' : hot + ' +1'}</Text>
        </Button>
        <VStack>
          <Text modifiers={[font({ size: 20, weight: 'bold' })]}>{String(shown)}</Text>
          <Text modifiers={[font({ size: 11 })]}>{props.labelToday}</Text>
        </VStack>
      </HStack>
    );
  }

  return (
    <VStack modifiers={[containerBackground('#1E2440', 'widget'), padding({ all: 8 })]}>
      <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle('#FFFFFF')]}>{hot}</Text>
      <Text modifiers={[font({ size: 34, weight: 'heavy' }), foregroundStyle('#FFFFFF')]}>{String(shown)}</Text>
      <Text modifiers={[font({ size: 11 }), foregroundStyle('#C9CCE0')]}>{props.labelToday}</Text>
      <Button target="plusOne" onPress={plusOne} modifiers={[buttonStyle('borderedProminent')]}>
        <Text modifiers={[font({ size: 15, weight: 'bold' })]}>+1</Text>
      </Button>
    </VStack>
  );
};

export default createWidget<HotFlashWidgetProps>('HotFlashWidget', HotFlashWidget, {
  count: 0,
  day: '',
  pending: [],
  iconOnly: false,
  labelHot: 'Sıcak basması',
  labelToday: 'bugün',
});
