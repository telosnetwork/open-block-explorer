import { getBaseProducerPay24h, getMaxPaidProducers, getProducerReward24h } from 'src/utils/producer-pay';

const TESTNET = '1eaa0824707c8c16bd25145493bf062aecddfeb56c736f6ba6397f3195f33c9f';
const MAINNET = '4667b205c6838ef70ff7988f6e8257e8be0e1284a2f59699054a018f743b1d11';
const averages = [{ type: 0, value: 141 }, { type: 1, value: 148 }, { type: 2, value: 158 }];

describe('producer payment estimates', () => {
    it('uses four paid standby positions only on Telos testnet', () => {
        expect(getMaxPaidProducers(TESTNET)).toBe(25);
        expect(getMaxPaidProducers(MAINNET)).toBe(35);
        expect(getMaxPaidProducers('other-chain')).toBe(35);
    });

    it('agrees with all 25 observed 2026-11-13 half-hour credits annualized to a day', () => {
        const observedUnits = [111232, 109378, 107524, 105670, 103817, 101963, 100109,
            98255, 96401, 94547, 92693, 90839, 88986, 87132, 85278, 83424,
            81570, 79716, 77862, 76008, 74155, 55616, 54689, 53762, 52835];
        const base = getBaseProducerPay24h(TESTNET, 27, averages);
        observedUnits.forEach((units, i) => {
            // Each snapshot floors to 0.0001 TLOS; 48 snapshots per day.
            expect(Math.abs(getProducerReward24h(i + 1, base, 25) - units * 48 / 10000)).toBeLessThan(0.0048);
        });
        expect(getProducerReward24h(1, base, 25).toFixed(0)).toBe('534');
        expect(getProducerReward24h(25, base, 25).toFixed(0)).toBe('254');
    });

    it('pays rank 25 and no new estimated rewards at ranks 26 and 35 on testnet', () => {
        const base = getBaseProducerPay24h(TESTNET, 40, averages);
        expect(getProducerReward24h(25, base, 25)).toBeGreaterThan(0);
        expect(getProducerReward24h(26, base, 25)).toBe(0);
        expect(getProducerReward24h(35, base, 25)).toBe(0);
        expect(getProducerReward24h(0, base, 25)).toBe(0);
    });

    it('distributes the unchanged daily funding bucket across the paid set', () => {
        [1, 20, 21, 22, 25, 27, 40].forEach((count) => {
            const base = getBaseProducerPay24h(TESTNET, count, averages);
            let total = 0;
            for (let rank = 1; rank <= count; rank++) {
                total += getProducerReward24h(rank, base, 25);
            }
            expect(total).toBeCloseTo(10384.615384615385, 7);
        });
        expect(getBaseProducerPay24h(TESTNET, 0, averages)).toBe(0);
    });

    it('prefers the monthly oracle price and falls back to 14 then 7 days', () => {
        const monthly = { type: 2, value: 10000 };
        const fortnight = { type: 1, value: 5000 };
        const weekly = { type: 0, value: 2500 };
        expect(getBaseProducerPay24h(TESTNET, 25, [weekly, monthly, fortnight]))
            .toBe(getBaseProducerPay24h(TESTNET, 25, [monthly]));
        expect(getBaseProducerPay24h(TESTNET, 25, [weekly, fortnight]))
            .toBe(getBaseProducerPay24h(TESTNET, 25, [fortnight]));
        expect(getBaseProducerPay24h(TESTNET, 25, []))
            .toBe(getBaseProducerPay24h(TESTNET, 25, [{ type: 0, value: 1 }]));
    });

    it('preserves the existing mainnet estimate and 35-BP limit', () => {
        const base = getBaseProducerPay24h(MAINNET, 40, averages);
        expect(getProducerReward24h(1, base, 35)).toBeCloseTo(436.2020800377, 6);
        expect(getProducerReward24h(35, base, 35)).toBeGreaterThan(0);
        expect(getProducerReward24h(36, base, 35)).toBe(0);
    });
});
