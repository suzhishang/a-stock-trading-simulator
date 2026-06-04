/**
 * 股票价格生成器 - 模拟真实股票价格波动
 * 使用几何布朗运动模型模拟股价走势
 */

import { StockPrice } from "./types";
import { STOCK_LIST } from "./data";

// 每只股票的价格历史缓存
const priceHistory: Map<string, Map<string, StockPrice>> = new Map();

// 随机种子（基于日期生成确定性随机数）
function seededRandom(seed: number): () => number {
  return function () {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
}

/**
 * 生成指定日期范围内的所有股票价格数据
 */
export function generateAllPrices(startDate: string, endDate: string): void {
  const start = new Date(startDate);
  const end = new Date(endDate);

  for (const stock of STOCK_LIST) {
    const stockPrices = new Map<string, StockPrice>();
    let lastClose = stock.basePrice;

    // 为每只股票设置不同的波动特性
    const volatility = getStockVolatility(stock.code);
    const trend = getStockTrend(stock.code);

    const current = new Date(start);
    while (current <= end) {
      const dateStr = formatDate(current);

      // 跳过周末
      if (current.getDay() === 0 || current.getDay() === 6) {
        current.setDate(current.getDate() + 1);
        continue;
      }

      const price = generateDailyPrice(
        stock.code,
        dateStr,
        lastClose,
        volatility,
        trend
      );
      stockPrices.set(dateStr, price);
      lastClose = price.close;

      current.setDate(current.getDate() + 1);
    }

    priceHistory.set(stock.code, stockPrices);
  }
}

/**
 * 生成单日价格数据
 */
function generateDailyPrice(
  code: string,
  date: string,
  lastClose: number,
  volatility: number,
  trend: number
): StockPrice {
  // 使用日期和股票代码作为种子，确保同一天同一股票价格一致
  const seed = hashCode(date + code);
  const random = seededRandom(seed);

  // 几何布朗运动模型
  const dt = 1 / 252; // 假设一年252个交易日
  const drift = (trend - 0.5 * volatility * volatility) * dt;
  const diffusion = volatility * Math.sqrt(dt) * (random() * 2 - 1);

  // 收盘价
  const close = lastClose * Math.exp(drift + diffusion);

  // 开盘价（基于昨日收盘价小幅波动）
  const openRatio = 1 + (random() - 0.5) * 0.02;
  const open = lastClose * openRatio;

  // 最高价和最低价
  const high = Math.max(open, close) * (1 + random() * 0.02);
  const low = Math.min(open, close) * (1 - random() * 0.02);

  // 成交量（手）
  const baseVolume = 100000 + random() * 500000;
  const volume = Math.round(baseVolume);

  // 涨跌幅
  const change = ((close - lastClose) / lastClose) * 100;

  return {
    code,
    date,
    open: Math.round(open * 100) / 100,
    close: Math.round(close * 100) / 100,
    high: Math.round(high * 100) / 100,
    low: Math.round(low * 100) / 100,
    volume,
    change: Math.round(change * 100) / 100,
  };
}

/**
 * 获取股票波动率（A股妖股级别）
 */
function getStockVolatility(code: string): number {
  // A股妖股日波动率 - 极端行情，日波动12-18%
  const volatilityMap: Record<string, number> = {
    "600519": 0.08, // 茅台
    "000858": 0.085, // 五粮液
    "002594": 0.150, // 比亚迪 - 妖股
    "300750": 0.145, // 宁德时代 - 妖股
    "000725": 0.140, // 京东方 - 低价妖股
    "300059": 0.150, // 东方财富 - 券商妖股
    "000001": 0.085, // 平安银行
    "000063": 0.090, // 中兴通讯
    "000333": 0.082, // 美的集团
    "000651": 0.085, // 格力电器
    "002415": 0.090, // 海康威视
    "002714": 0.095, // 牧原股份
    "600000": 0.075, // 浦发银行
    "600036": 0.080, // 招商银行
    "600585": 0.082, // 海螺水泥
    "600887": 0.085, // 伊利股份
    "601318": 0.090, // 中国平安
    "601398": 0.070, // 工商银行
    "601857": 0.075, // 中国石油
    "000002": 0.100, // 万科A
  };
  return volatilityMap[code] || 0.090; // 默认波动率9%
}

/**
 * 获取股票趋势（年化收益率）
 * 模拟大牛市妖股行情
 */
function getStockTrend(code: string): number {
  // 大牛市妖股，33个交易日可能涨80-120%
  const trendMap: Record<string, number> = {
    "600519": 0.60, // 茅台
    "000858": 0.65, // 五粮液
    "002594": 1.50, // 比亚迪妖股
    "300750": 1.45, // 宁德时代妖股
    "000725": 1.30, // 京东方 - 低价妖股
    "300059": 1.40, // 东方财富妖股
    "000001": 0.65, // 平安银行
    "000063": 0.70, // 中兴通讯
    "000333": 0.60, // 美的集团
    "000651": 0.55, // 格力电器
    "002415": 0.62, // 海康威视
    "002714": 0.50, // 牧原股份
    "600000": 0.40, // 浦发银行
    "600036": 0.50, // 招商银行
    "600585": 0.45, // 海螺水泥
    "600887": 0.50, // 伊利股份
    "601318": 0.65, // 中国平安
    "601398": 0.38, // 工商银行
    "601857": 0.40, // 中国石油
    "000002": 0.30, // 万科A
  };
  return trendMap[code] || 0.60; // 默认年化上涨60%
}

/**
 * 获取指定股票指定日期的价格
 */
export function getStockPrice(code: string, date: string): StockPrice | null {
  const prices = priceHistory.get(code);
  if (!prices) return null;
  return prices.get(date) || null;
}

/**
 * 获取指定股票的价格历史
 */
export function getStockPriceHistory(
  code: string,
  startDate?: string,
  endDate?: string
): StockPrice[] {
  const prices = priceHistory.get(code);
  if (!prices) return [];

  const result: StockPrice[] = [];
  const sortedDates = Array.from(prices.keys()).sort();

  for (const date of sortedDates) {
    if (startDate && date < startDate) continue;
    if (endDate && date > endDate) continue;
    const price = prices.get(date);
    if (price) result.push(price);
  }

  return result;
}

/**
 * 获取所有股票最新价格
 */
export function getAllStockPrices(date: string): Map<string, StockPrice> {
  const result = new Map<string, StockPrice>();
  for (const stock of STOCK_LIST) {
    const price = getStockPrice(stock.code, date);
    if (price) {
      result.set(stock.code, price);
    }
  }
  return result;
}

/**
 * 辅助函数：格式化日期
 */
function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * 辅助函数：字符串哈希
 */
function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

// 初始化价格数据
generateAllPrices("2026-04-01", "2026-05-31");
