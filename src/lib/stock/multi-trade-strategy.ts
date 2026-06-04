/**
 * 多笔交易最优策略分析
 * 找出能赚取最多钱的多笔买卖组合
 */

import { STOCK_LIST, TRADING_CONFIG, getStockByCode } from "./data";
import { getStockPrice } from "./price-generator";

interface SingleTrade {
  code: string;
  name: string;
  buyDate: string;
  sellDate: string;
  buyPrice: number;
  sellPrice: number;
  shares: number;
  buyCost: number;
  sellRevenue: number;
  profit: number;
  profitRate: number;
}

interface MultiTradeStrategy {
  trades: SingleTrade[];
  totalProfit: number;
  finalCash: number;
}

/**
 * 计算买入所需金额（含佣金）
 */
function calculateBuyCost(shares: number, price: number): number {
  const amount = shares * price;
  const commission = Math.max(
    amount * TRADING_CONFIG.commission,
    TRADING_CONFIG.minCommission
  );
  return Math.round((amount + commission) * 100) / 100;
}

/**
 * 计算卖出所得金额（扣除佣金和印花税）
 */
function calculateSellRevenue(shares: number, price: number): number {
  const amount = shares * price;
  const commission = Math.max(
    amount * TRADING_CONFIG.commission,
    TRADING_CONFIG.minCommission
  );
  const stampDuty = amount * TRADING_CONFIG.stampDuty;
  return Math.round((amount - commission - stampDuty) * 100) / 100;
}

/**
 * 获取所有交易日
 */
function getTradingDays(startDate: string, endDate: string): string[] {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const days: string[] = [];

  const current = new Date(start);
  while (current <= end) {
    if (current.getDay() !== 0 && current.getDay() !== 6) {
      days.push(formatDate(current));
    }
    current.setDate(current.getDate() + 1);
  }

  return days;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * 找出给定时间段内单笔最优交易
 */
function findBestSingleTrade(
  startDate: string,
  endDate: string,
  availableCash: number
): SingleTrade | null {
  const tradingDays = getTradingDays(TRADING_CONFIG.startDate, TRADING_CONFIG.endDate);
  const startIndex = tradingDays.indexOf(startDate);
  const endIndex = tradingDays.indexOf(endDate);
  
  if (startIndex === -1 || endIndex === -1 || startIndex >= endIndex) {
    return null;
  }

  let bestTrade: SingleTrade | null = null;
  let bestProfit = 0;

  for (const stock of STOCK_LIST) {
    for (let buyIdx = startIndex; buyIdx < endIndex; buyIdx++) {
      const buyDate = tradingDays[buyIdx];
      const buyPriceData = getStockPrice(stock.code, buyDate);
      if (!buyPriceData) continue;

      const buyPrice = buyPriceData.close;
      const maxShares = Math.floor(availableCash / buyPrice / 100) * 100;
      if (maxShares < 100) continue;

      const buyCost = calculateBuyCost(maxShares, buyPrice);
      if (buyCost > availableCash) continue;

      for (let sellIdx = buyIdx + 1; sellIdx <= endIndex; sellIdx++) {
        const sellDate = tradingDays[sellIdx];
        const sellPriceData = getStockPrice(stock.code, sellDate);
        if (!sellPriceData) continue;

        const sellPrice = sellPriceData.close;
        const sellRevenue = calculateSellRevenue(maxShares, sellPrice);
        const profit = sellRevenue - buyCost;

        if (profit > bestProfit) {
          bestProfit = profit;
          bestTrade = {
            code: stock.code,
            name: stock.name,
            buyDate,
            sellDate,
            buyPrice,
            sellPrice,
            shares: maxShares,
            buyCost,
            sellRevenue,
            profit: Math.round(profit * 100) / 100,
            profitRate: Math.round((profit / buyCost) * 10000) / 100,
          };
        }
      }
    }
  }

  return bestTrade;
}

/**
 * 使用贪心算法找出最优多笔交易策略
 * 策略：每次找到当前时间段内的最优交易，然后在该交易卖出后继续寻找下一个最优交易
 */
function findOptimalMultiTradeStrategy(): MultiTradeStrategy {
  const tradingDays = getTradingDays(TRADING_CONFIG.startDate, TRADING_CONFIG.endDate);
  let currentCash = TRADING_CONFIG.initialCash;
  let currentDate = tradingDays[0];
  const trades: SingleTrade[] = [];
  let iterations = 0;
  const maxIterations = 20; // 最多20笔交易

  console.log("开始寻找最优多笔交易策略...\n");

  while (iterations < maxIterations && currentDate < tradingDays[tradingDays.length - 1]) {
    // 找出当前时间段内的最优交易
    const bestTrade = findBestSingleTrade(
      currentDate,
      tradingDays[tradingDays.length - 1],
      currentCash
    );

    if (!bestTrade || bestTrade.profit <= 0) {
      // 没有找到盈利交易，结束
      break;
    }

    trades.push(bestTrade);
    currentCash = bestTrade.sellRevenue + (currentCash - bestTrade.buyCost);
    currentDate = tradingDays[tradingDays.indexOf(bestTrade.sellDate) + 1] || tradingDays[tradingDays.length - 1];

    console.log(`第${trades.length}笔交易: ${bestTrade.name} ${bestTrade.buyDate}->${bestTrade.sellDate} 利润: ¥${bestTrade.profit.toFixed(2)}`);

    iterations++;
  }

  // 计算剩余现金（如果最后没有完全投入）
  const totalProfit = trades.reduce((sum, t) => sum + t.profit, 0);

  return {
    trades,
    totalProfit: Math.round(totalProfit * 100) / 100,
    finalCash: Math.round((TRADING_CONFIG.initialCash + totalProfit) * 100) / 100,
  };
}

/**
 * 尝试所有可能的交易组合，找出真正的最优解
 * 使用动态规划思想：在每个交易日，计算持有现金的最大值
 */
function findTrueOptimalStrategy(): MultiTradeStrategy {
  const tradingDays = getTradingDays(TRADING_CONFIG.startDate, TRADING_CONFIG.endDate);
  
  // 对于每一天，记录最大现金值
  // dp[i] = 第i天结束时能拥有的最大现金
  const dp: number[] = new Array(tradingDays.length).fill(0);
  dp[0] = TRADING_CONFIG.initialCash;
  
  // 记录交易路径
  const tradeHistory: SingleTrade[][] = new Array(tradingDays.length).fill(null).map(() => []);

  console.log("使用动态规划寻找真正最优策略...\n");
  console.log(`交易日数: ${tradingDays.length}, 初始资金: ¥${TRADING_CONFIG.initialCash}\n`);

  for (let dayIdx = 1; dayIdx < tradingDays.length; dayIdx++) {
    // 默认情况：不交易，现金保持前一天
    dp[dayIdx] = dp[dayIdx - 1];
    tradeHistory[dayIdx] = [...tradeHistory[dayIdx - 1]];

    // 尝试在之前的某天买入，今天卖出
    for (let buyIdx = 0; buyIdx < dayIdx; buyIdx++) {
      const cashBeforeBuy = buyIdx === 0 ? TRADING_CONFIG.initialCash : dp[buyIdx];
      const previousTrades = [...tradeHistory[buyIdx]];

      for (const stock of STOCK_LIST) {
        const buyPriceData = getStockPrice(stock.code, tradingDays[buyIdx]);
        const sellPriceData = getStockPrice(stock.code, tradingDays[dayIdx]);
        if (!buyPriceData || !sellPriceData) continue;

        const buyPrice = buyPriceData.close;
        const sellPrice = sellPriceData.close;
        
        const maxShares = Math.floor(cashBeforeBuy / buyPrice / 100) * 100;
        if (maxShares < 100) continue;

        const buyCost = calculateBuyCost(maxShares, buyPrice);
        if (buyCost > cashBeforeBuy) continue;

        const sellRevenue = calculateSellRevenue(maxShares, sellPrice);
        const remainingCash = cashBeforeBuy - buyCost;
        const totalCash = sellRevenue + remainingCash;

        if (totalCash > dp[dayIdx]) {
          dp[dayIdx] = totalCash;
          const trade: SingleTrade = {
            code: stock.code,
            name: stock.name,
            buyDate: tradingDays[buyIdx],
            sellDate: tradingDays[dayIdx],
            buyPrice,
            sellPrice,
            shares: maxShares,
            buyCost,
            sellRevenue,
            profit: Math.round((sellRevenue - buyCost) * 100) / 100,
            profitRate: Math.round(((sellRevenue - buyCost) / buyCost) * 10000) / 100,
          };
          tradeHistory[dayIdx] = [...previousTrades, trade];
        }
      }
    }
  }

  // 找到最后一天的最优结果
  let bestDayIdx = tradingDays.length - 1;
  let bestCash = dp[tradingDays.length - 1];

  // 可能在中间某天结束交易更优
  for (let i = 0; i < tradingDays.length; i++) {
    if (dp[i] > bestCash) {
      bestCash = dp[i];
      bestDayIdx = i;
    }
  }

  const trades = tradeHistory[bestDayIdx];
  const totalProfit = trades.reduce((sum, t) => sum + t.profit, 0);

  return {
    trades,
    totalProfit: Math.round(totalProfit * 100) / 100,
    finalCash: Math.round(bestCash * 100) / 100,
  };
}

/**
 * 打印多笔交易策略报告
 */
export function printMultiTradeStrategyReport(): void {
  console.log("\n========================================");
  console.log("A股模拟交易 - 多笔交易最优策略分析");
  console.log("========================================\n");

  console.log(`初始资金: ¥${TRADING_CONFIG.initialCash}`);
  console.log(`交易周期: ${TRADING_CONFIG.startDate} 至 ${TRADING_CONFIG.endDate}`);
  console.log(`佣金: 万分之三（最低5元）`);
  console.log(`印花税: 千分之一（仅卖出）\n`);

  // 使用动态规划找最优策略
  const strategy = findTrueOptimalStrategy();

  console.log("\n----------------------------------------");
  console.log("最优多笔交易策略");
  console.log("----------------------------------------\n");

  let runningCash = TRADING_CONFIG.initialCash;

  for (let i = 0; i < strategy.trades.length; i++) {
    const trade = strategy.trades[i];
    console.log(`【第${i + 1}笔交易】${trade.name} (${trade.code})`);
    console.log(`  买入日期: ${trade.buyDate}`);
    console.log(`  买入价格: ¥${trade.buyPrice.toFixed(2)}`);
    console.log(`  卖出日期: ${trade.sellDate}`);
    console.log(`  危出价格: ¥${trade.sellPrice.toFixed(2)}`);
    console.log(`  交易股数: ${trade.shares}股`);
    console.log(`  买入成本: ¥${trade.buyCost.toFixed(2)}（含佣金）`);
    console.log(`  危出收入: ¥${trade.sellRevenue.toFixed(2)}（扣费用）`);
    console.log(`  本次利润: ¥${trade.profit.toFixed(2)} (${trade.profitRate}%)`);
    
    runningCash = runningCash - trade.buyCost + trade.sellRevenue;
    console.log(`  交易后资金: ¥${runningCash.toFixed(2)}\n`);
  }

  console.log("========================================");
  console.log("★ 最终统计 ★");
  console.log("========================================\n");
  console.log(`交易笔数: ${strategy.trades.length} 笔`);
  console.log(`初始资金: ¥${TRADING_CONFIG.initialCash.toFixed(2)}`);
  console.log(`期末资金: ¥${strategy.finalCash.toFixed(2)}`);
  console.log(`总利润: ¥${strategy.totalProfit.toFixed(2)}`);
  console.log(`总收益率: ${((strategy.totalProfit / TRADING_CONFIG.initialCash) * 100).toFixed(2)}%`);
}

// 导出函数
export { findOptimalMultiTradeStrategy, findTrueOptimalStrategy };
