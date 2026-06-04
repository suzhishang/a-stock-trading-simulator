/**
 * 最优交易策略分析
 * 找出能赚取最多钱的买入/卖出日期和股票
 */

import { STOCK_LIST, TRADING_CONFIG, getStockByCode } from "./data";
import { getStockPrice } from "./price-generator";

interface TradeOpportunity {
  code: string;
  name: string;
  buyDate: string;
  sellDate: string;
  buyPrice: number;
  sellPrice: number;
  shares: number; // 可买入股数
  buyCost: number; // 买入总成本（含佣金）
  sellRevenue: number; // 卖出所得（扣除费用）
  profit: number; // 利润
  profitRate: number; // 收益率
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
 * 找出最优交易策略
 */
export function findBestTradeStrategy(): TradeOpportunity[] {
  const tradingDays = getTradingDays(TRADING_CONFIG.startDate, TRADING_CONFIG.endDate);
  const opportunities: TradeOpportunity[] = [];
  const initialCash = TRADING_CONFIG.initialCash;

  console.log(`分析 ${STOCK_LIST.length} 只股票，${tradingDays.length} 个交易日...`);

  // 遍历所有股票
  for (const stock of STOCK_LIST) {
    // 遍历所有可能的买入日期
    for (let buyIndex = 0; buyIndex < tradingDays.length - 1; buyIndex++) {
      const buyDate = tradingDays[buyIndex];
      const buyPriceData = getStockPrice(stock.code, buyDate);
      if (!buyPriceData) continue;

      const buyPrice = buyPriceData.close;

      // 计算可买入股数（向下取整到100的倍数）
      const maxShares = Math.floor(initialCash / buyPrice / 100) * 100;
      if (maxShares < 100) continue; // 买不起一手

      const buyCost = calculateBuyCost(maxShares, buyPrice);
      if (buyCost > initialCash) continue; // 资金不够

      // 遍历所有可能的卖出日期（买入之后）
      for (let sellIndex = buyIndex + 1; sellIndex < tradingDays.length; sellIndex++) {
        const sellDate = tradingDays[sellIndex];
        const sellPriceData = getStockPrice(stock.code, sellDate);
        if (!sellPriceData) continue;

        const sellPrice = sellPriceData.close;
        const sellRevenue = calculateSellRevenue(maxShares, sellPrice);
        const profit = sellRevenue - buyCost;
        const profitRate = (profit / buyCost) * 100;

        opportunities.push({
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
          profitRate: Math.round(profitRate * 100) / 100,
        });
      }
    }
  }

  // 按收益率排序，找出最优策略
  opportunities.sort((a, b) => b.profitRate - a.profitRate);

  return opportunities;
}

/**
 * 打印最优策略报告
 */
export function printBestStrategyReport(): void {
  const opportunities = findBestTradeStrategy();

  console.log("\n========================================");
  console.log("A股模拟交易 - 最优策略分析报告");
  console.log("========================================\n");

  console.log(`初始资金: ¥${TRADING_CONFIG.initialCash}`);
  console.log(`交易周期: ${TRADING_CONFIG.startDate} 至 ${TRADING_CONFIG.endDate}`);
  console.log(`佣金: 万分之三（最低5元）`);
  console.log(`印花税: 千分之一（仅卖出）\n`);

  console.log("----------------------------------------");
  console.log("TOP 10 最优交易机会（按收益率排序）");
  console.log("----------------------------------------\n");

  for (let i = 0; i < Math.min(10, opportunities.length); i++) {
    const opp = opportunities[i];
    console.log(`【第${i + 1}名】${opp.name} (${opp.code})`);
    console.log(`  买入: ${opp.buyDate} @ ¥${opp.buyPrice.toFixed(2)}`);
    console.log(`  卖出: ${opp.sellDate} @ ¥${opp.sellPrice.toFixed(2)}`);
    console.log(`  股数: ${opp.shares}股`);
    console.log(`  成本: ¥${opp.buyCost.toFixed(2)}`);
    console.log(`  收入: ¥${opp.sellRevenue.toFixed(2)}`);
    console.log(`  利润: ¥${opp.profit.toFixed(2)}`);
    console.log(`  收益率: ${opp.profitRate}%\n`);
  }

  // 最优策略
  const best = opportunities[0];
  console.log("========================================");
  console.log("★ 最优交易策略 ★");
  console.log("========================================\n");
  console.log(`股票: ${best.name} (${best.code})`);
  console.log(`行业: ${getStockByCode(best.code)?.industry}`);
  console.log(`买入日期: ${best.buyDate}`);
  console.log(`买入价格: ¥${best.buyPrice.toFixed(2)}`);
  console.log(`卖出日期: ${best.sellDate}`);
  console.log(`卖出价格: ¥${best.sellPrice.toFixed(2)}`);
  console.log(`持有天数: ${getTradingDays(best.buyDate, best.sellDate).length - 1} 天`);
  console.log(`买入股数: ${best.shares}股`);
  console.log(`买入成本: ¥${best.buyCost.toFixed(2)}（含佣金）`);
  console.log(`卖出收入: ¥${best.sellRevenue.toFixed(2)}（扣除费用）`);
  console.log(`净利润: ¥${best.profit.toFixed(2)}`);
  console.log(`收益率: ${best.profitRate}%`);
  console.log(`\n期末总资产: ¥${best.sellRevenue.toFixed(2)}`);
  console.log(`初始资金: ¥${TRADING_CONFIG.initialCash}`);
  console.log(`总收益: ¥${best.profit.toFixed(2)} (${best.profitRate}%)`);
}
