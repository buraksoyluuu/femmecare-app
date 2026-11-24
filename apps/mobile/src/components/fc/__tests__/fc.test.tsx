import { fireEvent, render, screen } from '@testing-library/react-native';

import { palette } from '@/theme/tokens';

import { Button } from '../Button';
import { CalendarDay } from '../CalendarDay';
import { Chip } from '../Chip';

const flat = (style: unknown) => Object.assign({}, ...([style].flat(Infinity) as object[]).filter(Boolean));

describe('FC/Button', () => {
  it('Primary: pembe zemin, beyaz yazı, basınca çağırır', async () => {
    const onPress = jest.fn();
    await render(<Button label="Devam" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(flat(screen.getByText('Devam').props.style).color).toBe(palette.white);
  });

  it('Disabled: basılamaz, gri yazı', async () => {
    const onPress = jest.fn();
    await render(<Button label="Devam" disabled onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
    expect(flat(screen.getByText('Devam').props.style).color).toBe(palette.ink400);
  });

  it('Loading: basılamaz ve meşgul olarak işaretlenir', async () => {
    const onPress = jest.fn();
    await render(<Button label="Devam" loading onPress={onPress} />);
    expect(screen.getByRole('button').props.accessibilityState).toMatchObject({ busy: true, disabled: true });
  });
});

describe('FC/Chip', () => {
  it('seçili durumda erişilebilirlikte işaretli', async () => {
    const onPress = jest.fn();
    await render(<Chip label="Kramp" selected onPress={onPress} />);
    const chip = screen.getByRole('checkbox');
    expect(chip.props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.press(chip);
    expect(onPress).toHaveBeenCalled();
  });
});

describe('FC/Calendar Day', () => {
  it('regl günü kırmızı zemin, kayıt noktası beyaz', async () => {
    await render(<CalendarDay day={12} type="period" hasLog onPress={() => {}} />);
    expect(flat(screen.getByTestId('day-12').props.style).backgroundColor).toBe(palette.red500);
    expect(flat(screen.getByTestId('day-12-dot').props.style).backgroundColor).toBe(palette.white);
  });

  it('gelecek gün (editDisabled) basılamaz', async () => {
    const onPress = jest.fn();
    await render(<CalendarDay day={30} type="editDisabled" onPress={onPress} />);
    await fireEvent.press(screen.getByTestId('day-30'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('kayıt yoksa nokta çizilmez', async () => {
    await render(<CalendarDay day={3} />);
    expect(screen.queryByTestId('day-3-dot')).toBeNull();
  });
});
