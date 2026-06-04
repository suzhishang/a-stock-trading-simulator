/**
 * 股票模拟交易系统 - 类型定义
 */

// 股票基础信息
export interface Stock {
  code: string; // 股票代码，如 "600519"
  name: string; // 股票名称，如 "贵州茅台"
  industry: string; // 所属行业
  basePrice: number; // 基准价格（用于生成价格波动）
}

// 股票每日价格数据
export interface StockPrice {
  code: string;
  date: string; // 日期 YYYY-MM-DD
  open: number; // 开盘价
  close: number; // 收盘价
  high: number; // 最高价
  low: number; // 最低价
  volume: number; // 成交量（手）
  change: number; // 涨跌幅（百分比）
}

// 持仓信息
export interface Position {
  code: string;
  name: string;
  shares: number; // 持有股数
  avgCost: number; // 平均成本价
  totalCost: number; // 总成本
}

// 交易记录
export interface Trade {
  id: string;
  code: string;
  name: string;
  type: "buy" | "sell"; // 买入或卖出
  shares: number; // 股数
  price: number; // 成交价格
  amount: number; // 成交金额
  date: string; // 交易日期
  time: string; // 交易时间
}

// 账户状态
export interface Account {
  initialCash: number; // 初始资金
  cash: number; // 现金余额
  positions: Position[]; // 持仓列表
  trades: Trade[]; // 交易记录
  currentDate: string; // 当前模拟日期
}

// 收益统计
export interface ProfitSummary {
  totalAssets: number; // 总资产（现金 + 持仓市值）
  cash: number; // 现金
  stockValue: number; // 持仓市值
  totalProfit: number; // 总收益
  profitRate: number; // 收益率
  realizedProfit: number; // 已实现收益（卖出盈亏）
  unrealizedProfit: number; // 未实现收益（持仓浮盈）
}
