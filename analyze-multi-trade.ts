/**
 * 运行多笔交易最优策略分析
 */

// 导入价格生成器（确保数据已初始化）
import "./src/lib/stock/price-generator";
import { printMultiTradeStrategyReport } from "./src/lib/stock/multi-trade-strategy";

printMultiTradeStrategyReport();
