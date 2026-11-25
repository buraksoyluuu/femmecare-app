import { StyleSheet, Text, View } from 'react-native';

import { fonts, palette } from '@/theme/tokens';

import { parseMarkdown, type Inline } from './markdown';

const Spans = ({ spans }: { spans: Inline[] }) => (
  <>
    {spans.map((s, i) => (
      <Text key={i} style={s.bold ? styles.bold : undefined}>
        {s.text}
      </Text>
    ))}
  </>
);

export function Markdown({ source }: { source: string }) {
  return (
    <View style={styles.wrap}>
      {parseMarkdown(source).map((b, i) => {
        if (b.type === 'ul')
          return (
            <View key={i} style={styles.list}>
              {b.items.map((it, j) => (
                <Text key={j} style={styles.p}>
                  •{'  '}
                  <Spans spans={it} />
                </Text>
              ))}
            </View>
          );
        return (
          <Text key={i} style={styles[b.type]} accessibilityRole={b.type === 'p' ? 'text' : 'header'}>
            <Spans spans={b.spans} />
          </Text>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  h1: { fontFamily: fonts.extrabold, fontSize: 20, color: palette.ink800 },
  h2: { fontFamily: fonts.extrabold, fontSize: 16, color: palette.ink800, marginTop: 4 },
  p: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 22, color: palette.ink700 },
  bold: { fontFamily: fonts.extrabold, color: palette.ink800 },
  list: { gap: 6 },
});
