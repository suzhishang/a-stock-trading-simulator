/**
 * 交易核心逻辑 - 买入、卖出、持仓管理
 */

import {
  Account,
  Position,
  Trade,
  StockPrice,
  ProfitSummary,
} from "./types";
import { STOCK_LIST, TRADING_CONFIG, getStockByCode } from "./data";
import { getStockPrice } from "./price-generator";

/**
 * 初始化账户
 */
export function initAccount(): Account {
  return {
    initialCash: TRADING_CONFIG.initialCash,
    cash: TRADING_CONFIG.initialCash,
    positions: [],
    trades: [],
    currentDate: TRADING_CONFIG.startDate,
  };
}

/**
 * 计算买入所需金额（含佣金）
 */
export function calculateBuyCost(shares: number, price: number): {
  amount: number;
  commission: number;
  total: number;
} {
  const amount = shares * price;
  const commission = Math.max(
    amount * TRADING_CONFIG.commission,
    TRADING_CONFIG.minCommission
  );
  return {
    amount: Math.round(amount * 100) / 100,
    commission: Math.round(commission * 100) / 100,
    total: Math.round((amount + commission) * 100) / 100,
  };
}

/**
 * 计算卖出所得金额（扣除佣金和印花税）
 */
export function calculateSellRevenue(shares: number, price: number): {
  amount: number;
  commission: number;
  stampDuty: number;
  total: number;
} {
  const amount = shares * price;
  const commission = Math.max(
    amount * TRADING_CONFIG.commission,
    TRADING_CONFIG.minCommission
  );
  const stampDuty = amount * TRADING_CONFIG.stampDuty;
  return {
    amount: Math.round(amount * 100) / 100,
    commission: Math.round(commission * 100) / 100,
    stampDuty: Math.round(stampDuty * 100) / 100,
    total: Math.round((amount - commission - stampDuty) * 100) / 100,
  };
}

/**
 * 买入股票
 */
export function buyStock(
  account: Account,
  code: string,
  shares: number,
  date: string
): {
  success: boolean;
  message: string;
  account: Account;
  trade?: Trade;
} {
  // 检查股票是否存在
  const stock = getStockByCode(code);
  if (!stock) {
    return {
      success: false,
      message: "股票代码不存在",
      account,
    };
  }

  // 检查股数是否有效（必须是100的整数倍）
  if (shares <= 0 || shares % TRADING_CONFIG.minShares !== 0) {
    return {
      success: false,
      message: `买入股数必须是${TRADING_CONFIG.minShares}的整数倍`,
      account,
    };
  }

  // 获取当日价格
  const priceData = getStockPrice(code, date);
  if (!priceData) {
    return {
      success: false,
      message: "当日无交易数据（可能为非交易日）",
      account,
    };
  }

  // 计算所需金额
  const { total } = calculateBuyCost(shares, priceData.close);

  // 检查资金是否足够
  if (total > account.cash) {
    return {
      success: false,
      message: `资金不足，需要${total.toFixed(2)}元，可用${account.cash.toFixed(2)}元`,
      account,
    };
  }

  // 创建交易记录
  const trade: Trade = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    code,
    name: stock.name,
    type: "buy",
    shares,
    price: priceData.close,
    amount: total,
    date,
    time: new Date().toLocaleTimeString("zh-CN"),
  };

  // 更新持仓
  const existingPosition = account.positions.find((p) => p.code === code);
  let newPositions: Position[];

  if (existingPosition) {
    // 加仓：更新平均成本
    const newShares = existingPosition.shares + shares;
    const newTotalCost = existingPosition.totalCost + total;
    const newAvgCost = newTotalCost / newShares;

    newPositions = account.positions.map((p) =>
      p.code === code
        ? {
            ...p,
            shares: newShares,
            avgCost: Math.round(newAvgCost * 100) / 100,
            totalCost: Math.round(newTotalCost * 100) / 100,
          }
        : p
    );
  } else {
    // 新开仓
    newPositions = [
      ...account.positions,
      {
        code,
        name: stock.name,
        shares,
        avgCost: Math.round((total / shares) * 100) / 100,
        totalCost: Math.round(total * 100) / 100,
      },
    ];
  }

  // 返回更新后的账户
  const newAccount: Account = {
    ...account,
    cash: Math.round((account.cash - total) * 100) / 100,
    positions: newPositions,
    trades: [...account.trades, trade],
  };

  return {
    success: true,
    message: `成功买入 ${stock.name}(${code}) ${shares}股，成交价${priceData.close}元，金额${total.toFixed(2)}元`,
    account: newAccount,
    trade,
  };
}

/**
 * 卖出股票
 */
export function sellStock(
  account: Account,
  code: string,
  shares: number,
  date: string
): {
  success: boolean;
  message: string;
  account: Account;
  trade?: Trade;
} {
  // 检查持仓
  const position = account.positions.find((p) => p.code === code);
  if (!position) {
    return {
      success: false,
      message: "未持有该股票",
      account,
    };
  }

  // 检查股数
  if (shares <= 0 || shares > position.shares) {
    return {
      success: false,
      message: `卖出股数无效，当前持有${position.shares}股`,
      account,
    };
  }

  // 获取股票信息
  const stock = getStockByCode(code);
  if (!stock) {
    return {
      success: false,
      message: "股票代码不存在",
      account,
    };
  }

  // 获取当日价格
  const priceData = getStockPrice(code, date);
  if (!priceData) {
    return {
      success: false,
      message: "当日无交易数据（可能为非交易日）",
      account,
    };
  }

  // 计算所得金额
  const { total } = calculateSellRevenue(shares, priceData.close);

  // 创建交易记录
  const trade: Trade = {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    code,
    name: stock.name,
    type: "sell",
    shares,
    price: priceData.close,
    amount: total,
    date,
    time: new Date().toLocaleTimeString("zh-CN"),
  };

  // 更新持仓
  let newPositions: Position[];
  if (shares === position.shares) {
    // 清仓
    newPositions = account.positions.filter((p) => p.code !== code);
  } else {
    // 减仓
    const costPerShare = position.totalCost / position.shares;
    const remainingCost = costPerShare * (position.shares - shares);
    newPositions = account.positions.map((p) =>
      p.code === code
        ? {
            ...p,
            shares: position.shares - shares,
            totalCost: Math.round(remainingCost * 100) / 100,
          }
        : p
    );
  }

  // 返回更新后的账户
  const newAccount: Account = {
    ...account,
    cash: Math.round((account.cash + total) * 100) / 100,
    positions: newPositions,
    trades: [...account.trades, trade],
  };

  return {
    success: true,
    message: `成功卖出 ${stock.name}(${code}) ${shares}股，成交价${priceData.close}元，金额${total.toFixed(2)}元`,
    account: newAccount,
    trade,
  };
}

/**
 * 计算收益统计
 */
export function calculateProfit(
  account: Account,
  date: string
): ProfitSummary {
  let stockValue = 0;
  let unrealizedProfit = 0;

  // 计算持仓市值和浮盈
  for (const position of account.positions) {
    const priceData = getStockPrice(position.code, date);
    const currentPrice = priceData?.close || position.avgCost;
    const value = position.shares * currentPrice;
    stockValue += value;
    unrealizedProfit += value - position.totalCost;
  }

  // 计算已实现收益（通过交易记录）
  let realizedProfit = 0;
  const buyTotals: Map<string, number> = new Map();

  for (const trade of account.trades) {
    if (trade.type === "buy") {
      const total = buyTotals.get(trade.code) || 0;
      buyTotals.set(trade.code, total + trade.amount);
    } else {
      // 卖险：简化计算，实际应该用FIFO或加权平均
      const buyTotal = buyTotals.get(trade.code) || 0;
      const avgBuyCost = buyTotal > 0 ? buyTotal : trade.amount; // 简化处理
      realizedProfit += trade.amount - avgBuyCost * (trade.shares / 100); // 简化
    }
  }

  // 更精确的已实现收益计算
  realizedProfit = 0;
  const costMap: Map<string, { totalCost: number; shares: number }> = new Map();

  for (const trade of account.trades) {
    if (trade.type === "buy") {
      const existing = costMap.get(trade.code) || { totalCost: 0, shares: 0 };
      costMap.set(trade.code, {
        totalCost: existing.totalCost + trade.amount,
        shares: existing.shares + trade.shares,
      });
    } else {
      const existing = costMap.get(trade.code);
      if (existing && existing.shares > 0) {
        const avgCost = existing.totalCost / existing.shares;
        const sellCost = avgCost * trade.shares;
        realizedProfit += trade.amount - sellCost;

        // 更新成本
        existing.totalCost -= sellCost;
        existing.shares -= trade.shares;
      }
    }
  }

  const totalAssets = account.cash + stockValue;
  const totalProfit = totalAssets - account.initialCash;
  const profitRate = (totalProfit / account.initialCash) * 100;

  return {
    totalAssets: Math.round(totalAssets * 100) / 100,
    cash: Math.round(account.cash * 100) / 100,
    stockValue: Math.round(stockValue * 100) / 100,
    totalProfit: Math.round(totalProfit * 100) / 100,
    profitRate: Math.round(profitRate * 100) / 100,
    realizedProfit: Math.round(realizedProfit * 100) / 100,
    unrealizedProfit: Math.round(unrealizedProfit * 100) / 100,
  };
}

/**
 * 获取所有可用交易日
 */
export function getTradingDays(): string[] {
  const start = new Date(TRADING_CONFIG.startDate);
  const end = new Date(TRADING_CONFIG.endDate);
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

/**
 * 格式化日期
 */
function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * 导出股票列表供UI使用
 */
export { STOCK_LIST };
