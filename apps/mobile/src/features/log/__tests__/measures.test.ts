import { withMeasures } from '../measures';

test('ölçümler m. önekiyle, aralık dışı değerler atılır', () => {
  expect(withMeasures({ hotFlash: 2, 'm.bpSys': 999 }, { bpSys: 128, bpDia: 82, sleepH: 6.25 })).toEqual({ hotFlash: 2, 'm.bpSys': 128, 'm.bpDia': 82, 'm.sleepH': 6.3 });
  expect(withMeasures({}, { bpSys: 20, sleepH: null })).toEqual({});
});
