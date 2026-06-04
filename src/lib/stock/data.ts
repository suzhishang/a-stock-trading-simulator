/**
 * 模拟A股数据 - 基于2026年真实A股数据模拟
 */

import { Stock } from "./types";

// 模拟的A股股票列表（涵盖多个行业）
export const STOCK_LIST: Stock[] = [
  // 科技/电子
  { code: "000001", name: "平安银行", industry: "银行", basePrice: 12.5 },
  { code: "000002", name: "万科A", industry: "房地产", basePrice: 8.2 },
  { code: "000063", name: "中兴通讯", industry: "通信设备", basePrice: 28.5 },
  { code: "000333", name: "美的集团", industry: "家电", basePrice: 52.8 },
  { code: "000651", name: "格力电器", industry: "家电", basePrice: 38.5 },
  { code: "000725", name: "京东方A", industry: "面板", basePrice: 4.2 },
  { code: "000858", name: "五粮液", industry: "白酒", basePrice: 145.0 },
  { code: "002415", name: "海康威视", industry: "安防", basePrice: 32.5 },
  { code: "002594", name: "比亚迪", industry: "新能源车", basePrice: 220.0 },
  { code: "002714", name: "牧原股份", industry: "养殖", basePrice: 42.5 },
  { code: "300059", name: "东方财富", industry: "金融科技", basePrice: 18.5 },
  { code: "300750", name: "宁德时代", industry: "电池", basePrice: 185.0 },
  { code: "600000", name: "浦发银行", industry: "银行", basePrice: 8.5 },
  { code: "600036", name: "招商银行", industry: "银行", basePrice: 35.8 },
  { code: "600519", name: "贵州茅台", industry: "白酒", basePrice: 1580.0 },
  { code: "600585", name: "海螺水泥", industry: "建材", basePrice: 28.5 },
  { code: "600887", name: "伊利股份", industry: "乳制品", basePrice: 28.0 },
  { code: "601318", name: "中国平安", industry: "保险", basePrice: 45.5 },
  { code: "601398", name: "工商银行", industry: "银行", basePrice: 5.2 },
  { code: "601857", name: "中国石油", industry: "石油", basePrice: 7.8 },
];

// 交易时间配置
export const TRADING_CONFIG = {
  startDate: "2026-04-10", // 开始日期
  endDate: "2026-05-26", // 结束日期
  settlementDate: "2026-05-30", // 结算日期
  initialCash: 10000, // 初始资金
  minShares: 100, // 最小买入股数（A股一手100股）
  commission: 0.0003, // 佣金率（万分之三）
  minCommission: 5, // 最低佣金5元
  stampDuty: 0.001, // 印花税（千分之一，仅卖出）
};

/**
 * 获取股票信息
 */
export function getStockByCode(code: string): Stock | undefined {
  return STOCK_LIST.find((s) => s.code === code);
}
