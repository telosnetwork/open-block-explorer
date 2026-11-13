const TELOS_TESTNET_CHAIN_ID =
    '1eaa0824707c8c16bd25145493bf062aecddfeb56c736f6ba6397f3195f33c9f';

export interface ProducerPayAverage {
    type: number;
    value: number;
}

export function getMaxPaidProducers(chainId: string): number {
    return chainId === TELOS_TESTNET_CHAIN_ID ? 25 : 35;
}

export function getBaseProducerPay24h(
    chainId: string,
    producerCount: number,
    averages: ProducerPayAverage[],
): number {
    const count = Math.min(producerCount, getMaxPaidProducers(chainId));
    if (count <= 0) {
        return 0;
    }

    const isTelosTestnet = chainId === TELOS_TESTNET_CHAIN_ID;
    // The testnet system contract prefers 30, then 14, then 7 days.
    const price = isTelosTestnet
        ? [2, 1, 0].map(type => averages.find(row => row.type === type))
            .find(row => row !== undefined)?.value ?? 1
        : averages[0]?.value ?? 1;
    // Telos system contracts use 52 weeks per year for bucket funding.
    const daysPerYear = isTelosTestnet ? 52 * 7 : 365;
    const dailyBucket = Math.min(
        189000 * Math.pow(price / 10000, -0.516),
        315000,
    ) * 12 / daysPerYear;
    const shares = count <= 21
        ? (count / 2) * (2 * 1.2 - (count - 1) * 0.02) * 2
        : 42 + ((count - 21) / 2) * (2 * 1.2 - (count - 22) * 0.02);

    return dailyBucket * 2 / shares;
}

export function getProducerReward24h(
    rank: number,
    basePay: number,
    maxPaidProducers: number,
): number {
    if (rank < 1 || rank > maxPaidProducers) {
        return 0;
    }
    return rank <= 21
        ? basePay * ((122 - 2 * rank) / 100)
        : (basePay / 2) * ((164 - 2 * rank) / 100);
}
